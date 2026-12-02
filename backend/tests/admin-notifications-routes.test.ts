import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const mocks = vi.hoisted(() => ({ auth: vi.fn(), findMany: vi.fn(), count: vi.fn(), updateMany: vi.fn(), groupBy: vi.fn(), events: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireAdminPermission: mocks.auth }));
vi.mock("@/lib/prisma", () => ({ prisma: { adminNotification: { findMany: mocks.findMany, count: mocks.count, updateMany: mocks.updateMany }, order: { groupBy: mocks.groupBy }, adminNotificationEvent: { findMany: mocks.events } } }));
import { GET, PATCH } from "@/app/api/admin/notifications/route";
function request(method = "GET", body?: unknown) { return new NextRequest("https://kabijoux.com.br/api/admin/notifications", { method, ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}) }); }
beforeEach(() => {
  vi.resetAllMocks(); mocks.auth.mockResolvedValue({ id: "staff-1", role: "EMPLOYEE", permissions: ["notifications.view", "orders.view"] });
  mocks.findMany.mockResolvedValue([{ id: "notice-1", adminId: "staff-1", type: "PAYMENT_CONFIRMED", eventId: "event-1" }]);
  mocks.count.mockResolvedValue(1); mocks.groupBy.mockResolvedValue([{ status: "PAGAMENTO_APROVADO", _count: { _all: 1 } }]);
  mocks.events.mockResolvedValue([{ id: "event-1", payload: { total: "189.90", orderNumber: "1048", quantity: 3, paymentStatus: "PAGO" } }]);
  mocks.updateMany.mockResolvedValue({ count: 1 });
});
describe("notification APIs", () => {
  it("scopes history and unread counts to the authenticated staff member and removes restricted values", async () => {
    const response = await GET(request()); const { data } = await response.json();
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ adminId: "staff-1" }), take: 21 }));
    expect(mocks.count).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ adminId: "staff-1", readAt: null }) }));
    expect(data.items[0].summary.total).toBeUndefined(); expect(data.items[0].summary.quantity).toBe(3);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });
  it("marks only the caller's notifications as read", async () => {
    expect((await PATCH(request("PATCH", { id: "notice-1" }))).status).toBe(200);
    expect(mocks.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ adminId: "staff-1", id: "notice-1", readAt: null }) }));
  });
  it("rejects attempts to supply another user's id", async () => {
    expect((await PATCH(request("PATCH", { id: "notice-1", adminId: "another-user" }))).status).toBe(422); expect(mocks.updateMany).not.toHaveBeenCalled();
  });
  it("rejects a cross-origin mutation before authentication or database calls", async () => {
    const req = new NextRequest("https://kabijoux.com.br/api/admin/notifications", { method: "PATCH", headers: { origin: "https://attacker.example", "Content-Type": "application/json" }, body: '{"all":true}' });
    expect((await PATCH(req)).status).toBe(403); expect(mocks.auth).not.toHaveBeenCalled();
  });
  it("returns 401 for a revoked session", async () => {
    mocks.auth.mockRejectedValue(new Error("Sessão revogada")); expect((await GET(request())).status).toBe(401); expect(mocks.findMany).not.toHaveBeenCalled();
  });
});
