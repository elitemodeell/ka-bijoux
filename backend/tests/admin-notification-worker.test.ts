import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ query: vi.fn(), update: vi.fn(), event: vi.fn(), setting: vi.fn(), recipient: vi.fn(), subscription: vi.fn(), admin: vi.fn(), preference: vi.fn(), notice: vi.fn(), revokePush: vi.fn(), cleanup: vi.fn(), email: vi.fn(), push: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: {
  $queryRaw: mocks.query, adminNotificationDelivery: { updateMany: mocks.update }, adminNotificationEvent: { findUnique: mocks.event },
  adminNotificationSetting: { findUnique: mocks.setting }, adminEmailRecipient: { findUnique: mocks.recipient },
  adminPushSubscription: { findUnique: mocks.subscription, updateMany: mocks.revokePush }, admin: { findUnique: mocks.admin },
  adminNotificationPreference: { findUnique: mocks.preference }, adminNotification: { findUnique: mocks.notice }, adminRealtimeTicket: { deleteMany: mocks.cleanup },
} }));
vi.mock("@/lib/email/resend", () => ({ sendTransactionalEmail: mocks.email }));
vi.mock("@/lib/admin-web-push", () => ({ sendAdminWebPush: mocks.push }));
import { processAdminNotificationQueue } from "@/lib/admin-notification-worker";
const job = { id: "delivery-1", eventId: "event-1", targetId: "recipient-1", channel: "EMAIL", attempts: 1 };
beforeEach(() => {
  vi.resetAllMocks(); vi.stubEnv("ADMIN_NOTIFICATIONS_DELIVERY_ENABLED", "true");
  mocks.query.mockResolvedValueOnce([]).mockResolvedValueOnce([job]);
  mocks.event.mockResolvedValue({ id: "event-1", type: "PAYMENT_CONFIRMED", orderId: "order-1", payload: { orderNumber: "1048", total: "189.90", quantity: 3, paymentStatus: "PAGO", occurredAt: "2026-12-02T12:00:00Z" } });
  mocks.setting.mockResolvedValue(null); mocks.recipient.mockResolvedValue({ active: true, emailVerifiedAt: new Date(), email: "delivered@resend.dev", types: ["PAYMENT_CONFIRMED"] });
  mocks.email.mockResolvedValue({ ok: true, providerId: "resend-1" });
});
describe("administrative notification worker", () => {
  it("never sends commercial information to an unverified mailbox", async () => {
    mocks.recipient.mockResolvedValue({ active: true, emailVerifiedAt: null, email: "delivered@resend.dev", types: ["PAYMENT_CONFIRMED"] });
    await processAdminNotificationQueue(); expect(mocks.email).not.toHaveBeenCalled();
    expect(mocks.update).toHaveBeenLastCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: "CANCELLED" }) }));
  });
  it("sends an independent email recipient with a stable provider idempotency key", async () => {
    expect(await processAdminNotificationQueue()).toEqual({ enabled: true, processed: 1 });
    expect(mocks.email).toHaveBeenCalledWith(expect.objectContaining({ to: "delivered@resend.dev", idempotencyKey: "admin-notification/delivery-1", subject: "KA Bijoux — Nova venda confirmada!" }));
    expect(mocks.admin).not.toHaveBeenCalled();
    expect(mocks.update).toHaveBeenLastCalledWith(expect.objectContaining({ where: expect.objectContaining({ id: "delivery-1", lockId: expect.any(String) }), data: expect.objectContaining({ status: "SENT", providerId: "resend-1" }) }));
  });
  it("retries transient failures without persisting provider responses or secrets", async () => {
    mocks.email.mockResolvedValue({ ok: false, reason: "provider_error", status: 429 });
    await processAdminNotificationQueue();
    expect(mocks.update).toHaveBeenLastCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: "PENDING", lastError: "provider_error_429", nextAttemptAt: expect.any(Date) }) }));
  });
  it("cancels a recipient removed after the event was enqueued", async () => {
    mocks.recipient.mockResolvedValue(null); await processAdminNotificationQueue();
    expect(mocks.email).not.toHaveBeenCalled();
    expect(mocks.update).toHaveBeenLastCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: "CANCELLED" }) }));
  });
  it("does not send push after staff session revocation", async () => {
    mocks.query.mockReset().mockResolvedValueOnce([]).mockResolvedValueOnce([{ ...job, channel: "PUSH" }]);
    mocks.subscription.mockResolvedValue({ id: "subscription-1", adminId: "staff-1", active: true, sessionVersion: 1 });
    mocks.admin.mockResolvedValue({ id: "staff-1", role: "EMPLOYEE", active: true, sessionVersion: 2, permissions: ["notifications.view", "orders.view"] });
    mocks.preference.mockResolvedValue({ pushEnabled: true, types: ["PAYMENT_CONFIRMED"] });
    await processAdminNotificationQueue(); expect(mocks.push).not.toHaveBeenCalled();
    expect(mocks.update).toHaveBeenLastCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: "CANCELLED", lastError: "staff_access_revoked" }) }));
  });
  it("turns off invalid push subscriptions and stops retrying", async () => {
    mocks.query.mockReset().mockResolvedValueOnce([]).mockResolvedValueOnce([{ ...job, channel: "PUSH" }]);
    mocks.subscription.mockResolvedValue({ id: "subscription-1", adminId: "staff-1", active: true, sessionVersion: 1 });
    mocks.admin.mockResolvedValue({ id: "staff-1", role: "EMPLOYEE", active: true, sessionVersion: 1, permissions: ["notifications.view", "orders.view"] });
    mocks.preference.mockResolvedValue({ pushEnabled: true, types: ["PAYMENT_CONFIRMED"] }); mocks.notice.mockResolvedValue({ id: "notice-1" });
    mocks.push.mockRejectedValue({ statusCode: 410, body: "PRIVATE PROVIDER DATA" });
    await processAdminNotificationQueue();
    expect(mocks.revokePush).toHaveBeenCalledWith({ where: { id: "recipient-1" }, data: { active: false } });
    expect(mocks.update).toHaveBeenLastCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: "FAILED", lastError: "push_provider_410" }) }));
  });
  it("does nothing when delivery is paused", async () => {
    vi.stubEnv("ADMIN_NOTIFICATIONS_DELIVERY_ENABLED", "false");
    expect(await processAdminNotificationQueue()).toEqual({ enabled: false, processed: 0 }); expect(mocks.query).not.toHaveBeenCalled();
  });
  it("ignores exhausted/permanent deliveries instead of resending", async () => {
    mocks.email.mockResolvedValue({ ok: false, reason: "provider_error", status: 422 }); await processAdminNotificationQueue();
    expect(mocks.update).toHaveBeenLastCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: "FAILED", lastError: "provider_error_422" }) }));
  });
});
