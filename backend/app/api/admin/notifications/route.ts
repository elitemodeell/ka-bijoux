import type { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/admin-permissions";
import { NOTIFICATION_TYPES, type NotificationSummary } from "@/lib/admin-notification-types";
import { notificationActor, notificationError, notificationResponse, visibleNotificationTypes } from "@/lib/admin-notification-auth";

export async function GET(request: NextRequest) {
  try {
    const admin = await notificationActor(request);
    const visibleTypes = visibleNotificationTypes(admin);
    const params = request.nextUrl.searchParams;
    const type = params.get("type");
    if (type && !visibleTypes.includes(type as typeof NOTIFICATION_TYPES[number])) return notificationResponse({ items: [], unread: 0, nextCursor: null, counters: {} });
    const cursor = params.get("cursor")?.slice(0, 100);
    const singleId = params.get("id")?.slice(0, 100);
    const where = { adminId: admin.id, type: { in: type ? [type] : visibleTypes }, ...(singleId ? { id: singleId } : {}) };
    const [rows, unread, groups] = await Promise.all([
      prisma.adminNotification.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 21, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}) }),
      prisma.adminNotification.count({ where: { adminId: admin.id, readAt: null, type: { in: visibleTypes } } }),
      hasPermission(admin.role, admin.permissions, "orders.view") ? prisma.order.groupBy({ by: ["status"], _count: { _all: true } }) : [],
    ]);
    const page = rows.slice(0, 20);
    const events = await prisma.adminNotificationEvent.findMany({ where: { id: { in: page.map(row => row.eventId) } }, select: { id: true, payload: true } });
    const byId = new Map(events.map(event => [event.id, event.payload as NotificationSummary]));
    const showValues = hasPermission(admin.role, admin.permissions, "financial.view");
    const items = page.map(row => {
      const { total, ...summary } = byId.get(row.eventId) ?? {};
      return { ...row, summary: { ...summary, ...(showValues ? { total } : {}) } };
    });
    return notificationResponse({ items, unread, nextCursor: rows.length > 20 ? page[19].id : null, counters: Object.fromEntries(groups.map(group => [group.status, group._count._all])) });
  } catch (error) { return notificationError(error); }
}

const readSchema = z.union([z.object({ all: z.literal(true) }).strict(), z.object({ id: z.string().min(1).max(100) }).strict()]);
export async function PATCH(request: NextRequest) {
  try {
    const admin = await notificationActor(request);
    const input = readSchema.parse(await request.json());
    const now = new Date();
    const result = await prisma.adminNotification.updateMany({ where: { adminId: admin.id, type: { in: visibleNotificationTypes(admin) }, readAt: null, createdAt: { lte: now }, ...("id" in input ? { id: input.id } : {}) }, data: { readAt: now } });
    return notificationResponse({ updated: result.count });
  } catch (error) { return notificationError(error); }
}
