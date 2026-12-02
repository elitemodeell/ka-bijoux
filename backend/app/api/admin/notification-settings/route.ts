import { randomUUID } from "node:crypto";
import { after, type NextRequest } from "next/server";
import { clearConfirmation, recipientSelect, sendVerification } from "@/lib/admin-verification";
export const maxDuration = 60;
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { notificationActor, notificationError, notificationResponse } from "@/lib/admin-notification-auth";
import { NOTIFICATION_TYPES } from "@/lib/admin-notification-types";
import { writeAdminAudit } from "@/lib/admin-audit";
import { isResendConfigured } from "@/lib/email/resend";
import { rateLimit } from "@/lib/ratelimit";
import { scheduleAdminNotificationDispatch } from "@/lib/admin-notification-dispatch";

const recipientSchema = z.object({ name: z.string().trim().min(2).max(100), email: z.string().trim().toLowerCase().email().max(254), active: z.boolean(), types: z.array(z.literal("PAYMENT_CONFIRMED")).max(1) }).strict();
const editSchema = z.object({ id: z.string().min(1).max(100), recipient: recipientSchema }).strict();

export async function GET(request: NextRequest) {
  try {
    await notificationActor(request, true);
    const page = z.coerce.number().int().min(1).max(100_000).parse(request.nextUrl.searchParams.get("page") ?? 1);
    const [recipients, settings, deliveries, total] = await Promise.all([
      prisma.adminEmailRecipient.findMany({ orderBy: { name: "asc" }, take: 200, select: recipientSelect }),
      prisma.adminNotificationSetting.findMany(),
      prisma.adminNotificationDelivery.findMany({ where: { channel: "EMAIL" }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * 20, take: 20, select: { id: true, eventId: true, targetId: true, status: true, attempts: true, lastError: true, providerId: true, createdAt: true, sentAt: true } }),
      prisma.adminNotificationDelivery.count({ where: { channel: "EMAIL" } }),
    ]);
    return notificationResponse({ recipients, settings: NOTIFICATION_TYPES.map(type => ({ type, enabled: settings.find(row => row.type === type)?.enabled ?? true })), deliveries, total, page, pageSize: 20, emailConfigured: isResendConfigured(), deliveryEnabled: process.env.ADMIN_NOTIFICATIONS_DELIVERY_ENABLED === "true" });
  } catch (error) { return notificationError(error); }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await notificationActor(request, true);
    const input = z.discriminatedUnion("action", [
      z.object({ action: z.literal("create"), recipient: recipientSchema }).strict(),
      z.object({ action: z.literal("test"), id: z.string().min(1).max(100) }).strict(),
      z.object({ action: z.enum(["resend", "revoke"]), id: z.string().min(1).max(100) }).strict(),
    ]).parse(await request.json());
    if (input.action === "create") {
      if (await prisma.adminEmailRecipient.count() >= 200) return notificationResponse({ error: "Limite de 200 destinatários atingido." }, 422);
      const limited = await rateLimit(request, { limit: 20, windowMs: 60 * 60_000, keyPrefix: "recipient-create", failClosed: true }, actor.id);
      if (limited) return limited;
      const recipient = await prisma.adminEmailRecipient.create({ data: input.recipient, select: recipientSelect });
      await writeAdminAudit(request, actor, "notification.recipient_created", "admin_email_recipient", recipient.id);
      if (recipient.active) after(() => sendVerification(recipient.id, "RECIPIENT"));
      return notificationResponse(recipient, 201);
    }
    const limited = await rateLimit(request, { limit: 3, windowMs: 10 * 60_000, keyPrefix: "admin-email-test", failClosed: true }, actor.id);
    if (limited) return limited;
    if (input.action === "revoke") {
      await prisma.$transaction(async tx => {
        await tx.adminEmailRecipient.update({ where: { id: input.id }, data: { ...clearConfirmation, emailVerifiedAt: null, active: false } });
        await tx.adminNotificationDelivery.updateMany({ where: { targetId: input.id, channel: "EMAIL", status: "PENDING" }, data: { status: "CANCELLED", lastError: "confirmation_revoked" } });
      });
      await writeAdminAudit(request, actor, "verification.recipient_revoked", "admin_email_recipient", input.id);
      return notificationResponse({ revoked: true });
    }
    if (input.action === "resend") {
      after(() => sendVerification(input.id, "RECIPIENT"));
      return notificationResponse({ queued: true }, 202);
    }
    const recipient = await prisma.adminEmailRecipient.findUnique({ where: { id: input.id } });
    if (!recipient?.active || !recipient.emailVerifiedAt) return notificationResponse({ error: "O destinatário deve estar ativo e confirmar o endereço antes do teste." }, 422);
    if (!isResendConfigured() || process.env.ADMIN_NOTIFICATIONS_DELIVERY_ENABLED !== "true") return notificationResponse({ error: "O envio está pausado ou o e-mail não está configurado." }, 503);
    const event = await prisma.$transaction(async tx => {
      const event = await tx.adminNotificationEvent.create({ data: { key: `test:${randomUUID()}`, type: "TEST_EMAIL", payload: { orderNumber: "EXEMPLO-1048", total: "189.90", quantity: 3, paymentStatus: "PAGO", occurredAt: new Date().toISOString() } } });
      await tx.adminNotificationDelivery.create({ data: { eventId: event.id, channel: "EMAIL", targetId: recipient.id } });
      return event;
    });
    await writeAdminAudit(request, actor, "notification.test_email_requested", "admin_email_recipient", recipient.id);
    scheduleAdminNotificationDispatch();
    return notificationResponse({ queued: true, eventId: event.id }, 202);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return notificationResponse({ error: "Este endereço já foi cadastrado." }, 409);
    return notificationError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const actor = await notificationActor(request, true);
    const input = z.union([editSchema, z.object({ settings: z.array(z.object({ type: z.enum(NOTIFICATION_TYPES), enabled: z.boolean() }).strict()).max(10) }).strict()]).parse(await request.json());
    if ("settings" in input) {
      await prisma.$transaction(input.settings.map(setting => prisma.adminNotificationSetting.upsert({ where: { type: setting.type }, create: setting, update: { enabled: setting.enabled } })));
      await writeAdminAudit(request, actor, "notification.events_updated", "admin_notification_settings");
    } else {
      const limited = await rateLimit(request, { limit: 10, windowMs: 60 * 60_000, keyPrefix: "recipient-edit", failClosed: true }, `${actor.id}:${input.id}`);
      if (limited) return limited;
      let reconfirm = false;
      await prisma.$transaction(async tx => {
        const current = await tx.adminEmailRecipient.findUniqueOrThrow({ where: { id: input.id } });
        reconfirm = current.email !== input.recipient.email;
        await tx.adminEmailRecipient.update({ where: { id: input.id }, data: { ...input.recipient, ...(reconfirm ? { emailVerifiedAt: null, ...clearConfirmation } : {}), ...(!input.recipient.active ? clearConfirmation : {}) } });
        await tx.adminNotificationDelivery.updateMany({ where: { targetId: input.id, channel: "EMAIL", status: "PENDING" }, data: { status: "CANCELLED", lastError: "recipient_edited" } });
      });
      if (reconfirm && input.recipient.active) after(() => sendVerification(input.id, "RECIPIENT"));
      await writeAdminAudit(request, actor, "notification.recipient_updated", "admin_email_recipient", input.id);
    }
    return notificationResponse({ saved: true });
  } catch (error) { return notificationError(error); }
}

export async function DELETE(request: NextRequest) {
  try {
    const actor = await notificationActor(request, true);
    const { id } = z.object({ id: z.string().min(1).max(100) }).strict().parse(await request.json());
    await prisma.$transaction(async tx => {
      await tx.adminNotificationDelivery.updateMany({ where: { targetId: id, channel: "EMAIL", status: "PENDING" }, data: { status: "CANCELLED", lastError: "recipient_removed" } });
      await tx.adminEmailRecipient.delete({ where: { id } });
    });
    await writeAdminAudit(request, actor, "notification.recipient_removed", "admin_email_recipient", id);
    return notificationResponse({ removed: true });
  } catch (error) { return notificationError(error); }
}
