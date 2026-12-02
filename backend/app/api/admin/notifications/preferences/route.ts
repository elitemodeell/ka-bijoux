import type { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { NOTIFICATION_TYPES, DEFAULT_NOTIFICATION_TYPES } from "@/lib/admin-notification-types";
import { notificationActor, notificationError, notificationResponse, visibleNotificationTypes } from "@/lib/admin-notification-auth";
import { pushConfigured } from "@/lib/admin-web-push";

export async function GET(request: NextRequest) {
  try {
    const admin = await notificationActor(request);
    const preference = await prisma.adminNotificationPreference.findUnique({ where: { adminId: admin.id } });
    return notificationResponse({ preference: preference ?? { soundEnabled: false, pushEnabled: false, types: DEFAULT_NOTIFICATION_TYPES }, availableTypes: visibleNotificationTypes(admin), publicPushKey: pushConfigured() ? process.env.ADMIN_WEB_PUSH_PUBLIC_KEY : null });
  } catch (error) { return notificationError(error); }
}
const schema = z.object({ soundEnabled: z.boolean().optional(), pushEnabled: z.boolean().optional(), types: z.array(z.enum(NOTIFICATION_TYPES)).max(10).optional() }).strict();
export async function PATCH(request: NextRequest) {
  try {
    const admin = await notificationActor(request);
    const input = schema.parse(await request.json());
    const allowed = visibleNotificationTypes(admin);
    if (input.types?.some(type => !allowed.includes(type))) throw new Error("Acesso proibido");
    const preference = await prisma.adminNotificationPreference.upsert({ where: { adminId: admin.id }, create: { adminId: admin.id, ...input }, update: input });
    return notificationResponse(preference);
  } catch (error) { return notificationError(error); }
}
