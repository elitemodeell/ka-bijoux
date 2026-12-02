import { randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { notificationActor, notificationError, notificationResponse } from "@/lib/admin-notification-auth";
import { rateLimit } from "@/lib/ratelimit";

export async function POST(request: NextRequest) {
  try {
    const admin = await notificationActor(request);
    const limited = await rateLimit(request, { limit: 30, windowMs: 60 * 60_000, keyPrefix: "admin-realtime", failClosed: true }, admin.id);
    if (limited) return limited;
    const url = process.env.SUPABASE_URL;
    const anonKey = process.env.SUPABASE_ANON_KEY;
    if (!url || !anonKey) return notificationResponse({ configured: false });
    const expiresAt = new Date(Date.now() + 10 * 60_000);
    const topic = `admin-notifications:${randomBytes(32).toString("hex")}`;
    await prisma.adminRealtimeTicket.create({ data: { topic, adminId: admin.id, sessionVersion: admin.sessionVersion, expiresAt } });
    return notificationResponse({ configured: true, topic, url, anonKey, expiresAt });
  } catch (error) { return notificationError(error); }
}
