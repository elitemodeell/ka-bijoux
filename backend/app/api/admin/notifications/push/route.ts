import type { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { notificationActor, notificationError, notificationResponse } from "@/lib/admin-notification-auth";
import { pushConfigured, validPushEndpoint } from "@/lib/admin-web-push";

const schema = z.object({ endpoint: z.string().max(2000).refine(validPushEndpoint), keys: z.object({ p256dh: z.string().regex(/^[A-Za-z0-9_-]{87}$/), auth: z.string().regex(/^[A-Za-z0-9_-]{22}$/) }).strict() }).strict();
export async function POST(request: NextRequest) {
  try {
    const admin = await notificationActor(request);
    if (!pushConfigured()) return notificationResponse({ configured: false }, 503);
    const input = schema.parse(await request.json());
    await prisma.$transaction(async tx => {
      // Endpoint ownership follows the currently authenticated browser user, never a submitted user id.
      await tx.adminPushSubscription.upsert({ where: { endpoint: input.endpoint }, create: { adminId: admin.id, sessionVersion: admin.sessionVersion, endpoint: input.endpoint, ...input.keys }, update: { adminId: admin.id, sessionVersion: admin.sessionVersion, ...input.keys, active: true } });
      await tx.adminNotificationPreference.upsert({ where: { adminId: admin.id }, create: { adminId: admin.id, pushEnabled: true }, update: { pushEnabled: true } });
    });
    return notificationResponse({ enabled: true });
  } catch (error) { return notificationError(error); }
}
export async function DELETE(request: NextRequest) {
  try {
    const admin = await notificationActor(request);
    const { endpoint } = z.object({ endpoint: z.string().max(2000) }).strict().parse(await request.json());
    await prisma.adminPushSubscription.updateMany({ where: { endpoint, adminId: admin.id }, data: { active: false } });
    return notificationResponse({ enabled: false });
  } catch (error) { return notificationError(error); }
}
