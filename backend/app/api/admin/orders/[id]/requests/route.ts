import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminPermission } from "@/lib/auth";
import { notificationError, notificationResponse } from "@/lib/admin-notification-auth";
import { writeAdminAudit } from "@/lib/admin-audit";
import { scheduleAdminNotificationDispatch } from "@/lib/admin-notification-dispatch";
export const maxDuration = 60;
const schema = z.object({ type: z.enum(["CANCELLATION_REQUESTED", "RETURN_REQUESTED"]) }).strict();
export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const origin = request.headers.get("origin");
    if (origin && origin !== request.nextUrl.origin) throw new Error("Acesso proibido");
    const actor = await requireAdminPermission(request, "orders.update_status");
    const { id } = await context.params;
    const { type } = schema.parse(await request.json());
    const order = await prisma.order.findUnique({ where: { id }, select: { id: true, orderNumber: true, total: true, payment: { select: { status: true } }, items: { select: { quantity: true } } } });
    if (!order) return notificationResponse({ error: "Pedido não encontrado." }, 404);
    const summary = { orderNumber: order.orderNumber, total: String(order.total), paymentStatus: order.payment?.status ?? "AGUARDANDO", quantity: order.items.reduce((total, item) => total + item.quantity, 0), occurredAt: new Date().toISOString() };
    await prisma.$executeRaw`SELECT ka_admin_private.ka_admin_emit(${`${type}:${order.id}`},${type},${order.id},${order.id},${JSON.stringify(summary)}::jsonb)`;
    await writeAdminAudit(request, actor, `order.${type.toLowerCase()}`, "order", order.id);
    scheduleAdminNotificationDispatch();
    return notificationResponse({ registered: true, financialEffect: false });
  } catch (error) { return notificationError(error); }
}
