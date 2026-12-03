import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getPushReceipts, sendPushNotificationTicket } from "@/lib/notifications";
import type { CustomerOrderPushDelivery } from "@prisma/client";

export async function customerOrderPushEnabled() {
  return (await prisma.customerOrderPushConfig.findUnique({ where: { id: "orders" } }))?.enabled === true;
}

export function isPushEventCurrent(event: string, current: string, paid: boolean) {
  if (event === "RECEIVED") return !["CANCELADO", "REEMBOLSADO", "FALHA_NO_PAGAMENTO", "PAGAMENTO_EXPIRADO"].includes(current);
  if (event === "PAGAMENTO_APROVADO") return paid;
  return event === current;
}

export async function processCustomerOrderPushQueue(limit = 8) {
  if (!await customerOrderPushEnabled()) return { enabled: false, processed: 0, receipts: 0 };
  // Never retry a claimed job after an interrupted send: Expo has no idempotency key.
  await prisma.customerOrderPushDelivery.updateMany({ where: { state: "PROCESSING", lockedAt: { lt: new Date(Date.now() - 120_000) } }, data: { state: "UNKNOWN", lastError: "interrupted_send_unknown", lockId: null, lockedAt: null } });
  await prisma.customerOrderPushDelivery.updateMany({ where: { state: { in: ["PENDING", "ACCEPTED"] }, createdAt: { lt: new Date(Date.now() - 24 * 60 * 60_000) } }, data: { state: "EXPIRED", lastError: "delivery_window_expired" } });
  const lockId = randomUUID();
  const jobs = await prisma.$queryRaw<CustomerOrderPushDelivery[]>`
    WITH candidates AS (
      SELECT id FROM public.customer_order_push_deliveries
      WHERE state = 'PENDING' AND attempts < 4 AND "nextAttemptAt" <= now()
      ORDER BY "createdAt", id LIMIT ${Math.max(1, Math.min(limit, 16))} FOR UPDATE SKIP LOCKED
    ) UPDATE public.customer_order_push_deliveries d
      SET state='PROCESSING', "lockedAt"=now(), "lockId"=${lockId}, attempts=attempts+1
      FROM candidates c WHERE d.id=c.id RETURNING d.*`;
  for (const job of jobs) {
    let state = "UNKNOWN", lastError: string | null = "send_unknown", ticketId: string | null = null;
    try {
      const [device, notification, order] = await Promise.all([
        prisma.customerPushDevice.findUnique({ where: { token: job.token } }),
        prisma.notification.findUnique({ where: { id: job.notificationId } }),
        prisma.order.findUnique({ where: { id: job.orderId }, select: { status: true, customerId: true, payment: { select: { status: true } } } }),
      ]);
      if (!notification || notification.customerId !== job.customerId || device?.customerId !== job.customerId || order?.customerId !== job.customerId) {
        state = "CANCELLED"; lastError = "recipient_unavailable";
      } else if (!isPushEventCurrent(job.orderStatus, order.status, order.payment?.status === "PAGO")) {
        state = "CANCELLED"; lastError = "superseded_status";
      } else {
        const result = await sendPushNotificationTicket({ to: job.token, title: notification.title, body: notification.body,
          data: { orderId: job.orderId, customerId: job.customerId, notificationId: job.notificationId } });
        if (result.status === "accepted") { state = "ACCEPTED"; ticketId = result.ticketId; lastError = null; }
        else {
          lastError = result.error;
          state = result.status === "retry" && job.attempts < 4 ? "PENDING" : result.status === "unknown" ? "UNKNOWN" : "FAILED";
          if (result.status === "unregistered") await prisma.customerPushDevice.deleteMany({ where: { token: job.token, customerId: job.customerId } });
        }
      }
    } catch { /* Preserve ambiguous sends without exposing payloads or tokens. */ }
    await prisma.customerOrderPushDelivery.updateMany({ where: { id: job.id, state: "PROCESSING", lockId }, data: {
      state, lastError, ticketId, lockId: null, lockedAt: null,
      nextAttemptAt: new Date(Date.now() + (state === "ACCEPTED" ? 15 * 60_000 : 60_000 * 2 ** job.attempts)),
    } });
  }
  const pending = await prisma.customerOrderPushDelivery.findMany({ where: { state: "ACCEPTED", nextAttemptAt: { lte: new Date() }, ticketId: { not: null } }, take: 100, orderBy: { createdAt: "asc" } });
  if (pending.length) {
    const receipts = await getPushReceipts(pending.map(j => j.ticketId!));
    for (const job of pending) {
      const receipt = receipts[job.ticketId!];
      const error = receipt?.details?.error;
      await prisma.customerOrderPushDelivery.updateMany({ where: { id: job.id, state: "ACCEPTED" }, data: {
        // PROVIDER_CONFIRMED means APNs/FCM accepted it, never physical receipt.
        state: receipt?.status === "ok" ? "PROVIDER_CONFIRMED" : receipt?.status === "error" ? "FAILED" : "ACCEPTED",
        lastError: error && /^[A-Za-z]+$/.test(error) ? error : null,
        receiptCheckedAt: new Date(), nextAttemptAt: new Date(Date.now() + 5 * 60_000),
      } });
      if (error === "DeviceNotRegistered") await prisma.customerPushDevice.deleteMany({ where: { token: job.token, customerId: job.customerId } });
    }
  }
  return { enabled: true, processed: jobs.length, receipts: pending.length };
}
