import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { sendTransactionalEmail } from "@/lib/email/resend";
import { buildAdminNotificationEmail } from "@/lib/email/admin-notification-template";
import { NOTIFICATION_TYPES, notificationPermission, type AdminNotificationType, type NotificationSummary } from "@/lib/admin-notification-types";
import { hasPermission } from "@/lib/admin-permissions";
import { sendAdminWebPush } from "@/lib/admin-web-push";
import type { AdminNotificationDelivery } from "@prisma/client";

export function retryDelay(attempt: number) { return Math.min(60 * 60_000, 60_000 * 2 ** Math.max(0, attempt - 1)); }

export async function processAdminNotificationQueue(limit = 4) {
  if (process.env.ADMIN_NOTIFICATIONS_DELIVERY_ENABLED !== "true") return { enabled: false, processed: 0 };
  await prisma.$queryRaw`SELECT ka_admin_private.ka_admin_recover_notification_events()`;
  const lockId = randomUUID();
  // Expire ambiguous deliveries before Resend's 24-hour idempotency window ends.
  await prisma.adminNotificationDelivery.updateMany({ where: { status: { in: ["PENDING", "PROCESSING"] }, createdAt: { lt: new Date(Date.now() - 20 * 60 * 60_000) } }, data: { status: "FAILED", lastError: "delivery_window_expired" } });
  const jobs = await prisma.$queryRaw<AdminNotificationDelivery[]>`
    WITH candidates AS (
      SELECT id FROM public.admin_notification_deliveries
      WHERE attempts < 6 AND "nextAttemptAt" <= now()
        AND (status = 'PENDING' OR (status = 'PROCESSING' AND "lockedAt" < now() - interval '2 minutes'))
      ORDER BY "nextAttemptAt", id LIMIT ${Math.max(1, Math.min(limit, 4))} FOR UPDATE SKIP LOCKED
    ) UPDATE public.admin_notification_deliveries d SET status='PROCESSING',"lockedAt"=now(),"lockId"=${lockId},attempts=attempts+1
      FROM candidates c WHERE d.id=c.id RETURNING d.*`;
  for (const job of jobs) {
    let status = "SENT", lastError: string | null = null, providerId: string | null = null;
    try {
      const event = await prisma.adminNotificationEvent.findUnique({ where: { id: job.eventId } });
      if (!event) throw new Error("event_missing");
      const test = event.type === "TEST_EMAIL";
      const type = (test ? "PAYMENT_CONFIRMED" : event.type) as AdminNotificationType;
      if (!NOTIFICATION_TYPES.includes(type)) throw new Error("invalid_event_type");
      const setting = await prisma.adminNotificationSetting.findUnique({ where: { type } });
      if (!test && setting?.enabled === false) { status = "CANCELLED"; lastError = "event_disabled"; }
      else if (job.channel === "EMAIL") {
        const recipient = await prisma.adminEmailRecipient.findUnique({ where: { id: job.targetId } });
        if (!recipient?.active || !recipient.emailVerifiedAt || (!test && !recipient.types.includes(type))) { status = "CANCELLED"; lastError = "recipient_unverified_disabled_or_removed"; }
        else {
          const template = buildAdminNotificationEmail(type, event.payload as NotificationSummary, event.orderId, test);
          const delivery = await sendTransactionalEmail({ to: recipient.email, ...template, idempotencyKey: `admin-notification/${job.id}`, tags: [{ name: "flow", value: "admin-notification" }] });
          if (!delivery.ok) throw new Error(`${delivery.reason}${delivery.status ? `_${delivery.status}` : ""}`);
          providerId = delivery.providerId;
        }
      } else if (job.channel === "PUSH") {
        const subscription = await prisma.adminPushSubscription.findUnique({ where: { id: job.targetId } });
        const [admin, preference] = subscription ? await Promise.all([
          prisma.admin.findUnique({ where: { id: subscription.adminId }, select: { id: true, role: true, permissions: true, active: true, sessionVersion: true, mustChangePassword: true, emailVerifiedAt: true, emailVerificationRequired: true } }),
          prisma.adminNotificationPreference.findUnique({ where: { adminId: subscription.adminId } }),
        ]) : [null, null];
        if (!subscription?.active || !admin?.active || (!admin.emailVerifiedAt && admin.emailVerificationRequired) || admin.mustChangePassword || admin.sessionVersion !== subscription.sessionVersion || !preference?.pushEnabled || !preference.types.includes(type) || !hasPermission(admin.role, admin.permissions, "notifications.view") || !hasPermission(admin.role, admin.permissions, notificationPermission(type))) {
          status = "CANCELLED"; lastError = "staff_access_revoked";
        } else {
          const notification = await prisma.adminNotification.findUnique({ where: { adminId_eventId: { adminId: admin.id, eventId: event.id } }, select: { id: true } });
          if (!notification) { status = "CANCELLED"; lastError = "notification_unavailable"; }
          else await sendAdminWebPush(subscription, notification.id);
        }
      } else throw new Error("invalid_channel");
    } catch (error) {
      const code = typeof error === "object" && error && "statusCode" in error ? Number(error.statusCode) : 0;
      // Never persist provider bodies, endpoints, tokens or authentication keys.
      lastError = code ? `push_provider_${code}` : error instanceof Error && /^[a-z0-9_]+$/.test(error.message) ? error.message : "delivery_failed";
      const permanent = [400, 401, 403, 404, 410].includes(code) || /provider_error_(400|401|403|404|409|422)$/.test(lastError);
      status = permanent || job.attempts >= 6 ? "FAILED" : "PENDING";
      if ([404, 410].includes(code) && job.channel === "PUSH") await prisma.adminPushSubscription.updateMany({ where: { id: job.targetId }, data: { active: false } });
    }
    await prisma.adminNotificationDelivery.updateMany({ where: { id: job.id, lockId, status: "PROCESSING" }, data: {
      status, lastError, providerId, sentAt: status === "SENT" ? new Date() : null,
      nextAttemptAt: new Date(Date.now() + retryDelay(job.attempts)), lockedAt: null, lockId: null,
    } });
  }
  await prisma.adminRealtimeTicket.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  return { enabled: true, processed: jobs.length };
}
