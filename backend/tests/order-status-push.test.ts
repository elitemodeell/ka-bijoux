import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  requireAdminPermission: vi.fn(), requireCustomer: vi.fn(), audit: vi.fn(), send: vi.fn(),
  order: { findUnique: vi.fn(), updateMany: vi.fn() },
  history: { create: vi.fn() }, notification: { create: vi.fn() },
  devices: { findMany: vi.fn(), deleteMany: vi.fn(), upsert: vi.fn() },
  transaction: vi.fn(),
  durable: vi.fn(), dispatch: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ requireAdminPermission: mocks.requireAdminPermission, requireCustomer: mocks.requireCustomer }));
vi.mock("@/lib/prisma", () => ({ prisma: { order: mocks.order, customerPushDevice: mocks.devices, $transaction: mocks.transaction } }));
vi.mock("@/lib/admin-audit", () => ({ writeAdminAudit: mocks.audit }));
vi.mock("@/lib/customer-order-push-worker", () => ({ customerOrderPushEnabled: mocks.durable }));
vi.mock("@/lib/customer-order-push-dispatch", () => ({ scheduleCustomerOrderPushDispatch: mocks.dispatch }));
vi.mock("@/lib/admin-order-projection", () => ({ projectAdminOrder: (value: unknown) => value }));
vi.mock("@/lib/notifications", async (original) => ({ ...await original<typeof import("@/lib/notifications")>(), sendPushNotification: mocks.send }));
import { PATCH } from "@/app/api/orders/[id]/status/route";
import { POST, DELETE } from "@/app/api/customers/me/push-token/route";

let order: { id: string; orderNumber: string; customerId: string; shippingType: string; status: string; payment: { status: string } };
function update(status: string, extra = {}) {
  return PATCH(new NextRequest("https://example.test/api/orders/order-1/status", {
    method: "PATCH", body: JSON.stringify({ status, ...extra }), headers: { "Content-Type": "application/json" },
  }), { params: Promise.resolve({ id: "order-1" }) });
}
function deviceRequest(method: string, token: unknown) {
  return new NextRequest("https://example.test/api/customers/me/push-token", { method, body: JSON.stringify({ token }), headers: { "Content-Type": "application/json" } });
}
beforeEach(() => {
  vi.resetAllMocks();
  order = { id: "order-1", orderNumber: "KA-TEST", customerId: "customer-1", shippingType: "MOTOTAXI", status: "PAGAMENTO_APROVADO", payment: { status: "PAGO" } };
  mocks.requireAdminPermission.mockResolvedValue({ id: "admin-1" });
  mocks.requireCustomer.mockResolvedValue({ id: "customer-1" });
  mocks.order.findUnique.mockImplementation(async () => ({ ...order }));
  mocks.order.updateMany.mockImplementation(async ({ where, data }) => {
    if (where.status !== order.status) return { count: 0 };
    Object.assign(order, data); return { count: 1 };
  });
  mocks.transaction.mockImplementation((fn) => fn({ order: mocks.order, orderStatusHistory: mocks.history, notification: mocks.notification }));
  mocks.devices.findMany.mockResolvedValue([{ token: "ExpoPushToken[device_one]" }, { token: "ExponentPushToken[device_two]" }]);
  mocks.send.mockResolvedValue("accepted");
  mocks.durable.mockResolvedValue(false);
});

describe("order logistics and device push", () => {
  it.each([
    ["RETIRADA", "PRONTO_PARA_RETIRADA"], ["MOTOTAXI", "SAIU_PARA_ENTREGA"], ["CORREIOS", "ENVIADO_CORREIOS"],
  ])("follows the complete %s flow and ignores repeated updates", async (shippingType, dispatch) => {
    order.shippingType = shippingType;
    const stages = ["EM_SEPARACAO", "EMBALADO", ...(shippingType === "MOTOTAXI" ? ["DESPACHADO"] : []), dispatch, ...(shippingType === "CORREIOS" ? ["SAIU_PARA_ENTREGA"] : []), "ENTREGUE"];
    for (const status of stages) {
      expect((await update(status, status === "ENVIADO_CORREIOS" ? { trackingCode: "AB123456789BR" } : {})).status).toBe(200);
      expect((await update(status)).status).toBe(200);
    }
    expect(mocks.history.create).toHaveBeenCalledTimes(stages.length);
    expect(mocks.notification.create).toHaveBeenCalledTimes(stages.length);
    expect(mocks.send).toHaveBeenCalledTimes(stages.length * 2);
    expect(mocks.devices.findMany).toHaveBeenCalledWith({ where: { customerId: "customer-1" }, select: { token: true } });
    expect(mocks.send).toHaveBeenCalledWith(expect.objectContaining({ body: "Abra a KA Bijoux para ver a atualização.", data: { orderId: "order-1", customerId: "customer-1" } }));
    if (shippingType === "CORREIOS") expect(order).toHaveProperty("shippingTrackingCode", "AB123456789BR");
  });
  it.each([["RETIRADA", "SAIU_PARA_ENTREGA"], ["MOTOTAXI", "PRONTO_PARA_RETIRADA"], ["CORREIOS", "SAIU_PARA_ENTREGA"]])("rejects dispatch %s ? %s", async (shippingType, status) => {
    order.shippingType = shippingType; order.status = "EM_SEPARACAO";
    expect((await update(status)).status).toBe(409);
    expect(mocks.transaction).not.toHaveBeenCalled(); expect(mocks.send).not.toHaveBeenCalled();
  });
  it("requires tracking before dispatching through Correios", async () => {
    order.shippingType = "CORREIOS"; order.status = "EMBALADO";
    expect((await update("ENVIADO_CORREIOS")).status).toBe(422);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
  it("does not advance an unpaid order or allow a financial status from the panel", async () => {
    order.payment.status = "AGUARDANDO";
    expect((await update("EM_SEPARACAO")).status).toBe(409);
    expect((await update("PAGAMENTO_APROVADO")).status).toBe(422);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
  it("prevents duplicate history and push for concurrent updates", async () => {
    const responses = await Promise.all([update("EM_SEPARACAO"), update("EM_SEPARACAO")]);
    expect(responses.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(mocks.history.create).toHaveBeenCalledTimes(1);
    expect(mocks.notification.create).toHaveBeenCalledTimes(1);
    expect(mocks.send).toHaveBeenCalledTimes(2);
  });
  it("removes only an unregistered device owned by the customer", async () => {
    mocks.send.mockResolvedValueOnce("unregistered");
    expect((await update("EM_SEPARACAO")).status).toBe(200);
    expect(mocks.devices.deleteMany).toHaveBeenCalledExactlyOnceWith({ where: { token: "ExpoPushToken[device_one]", customerId: "customer-1" } });
  });
  it("requires an authorized panel account", async () => {
    mocks.requireAdminPermission.mockRejectedValue(new Error("Acesso proibido"));
    expect((await update("EM_SEPARACAO")).status).toBe(403);
    expect(mocks.order.findUnique).not.toHaveBeenCalled();
  });
  it("uses only the durable queue when the transactional trigger is active", async () => {
    mocks.durable.mockResolvedValue(true);
    expect((await update("EM_SEPARACAO")).status).toBe(200);
    expect(mocks.notification.create).not.toHaveBeenCalled();
    expect(mocks.send).not.toHaveBeenCalled();
    expect(mocks.dispatch).toHaveBeenCalledOnce();
  });
  it("requires packaging before dispatch and dispatch before local delivery", async () => {
    order.status = "EM_SEPARACAO";
    expect((await update("DESPACHADO")).status).toBe(409);
    expect((await update("SAIU_PARA_ENTREGA")).status).toBe(409);
    expect(mocks.send).not.toHaveBeenCalled();
  });
});

describe("device registration isolation", () => {
  it("upserts a device using only the authenticated customer", async () => {
    expect((await POST(deviceRequest("POST", "ExpoPushToken[device_one]"))).status).toBe(200);
    expect(mocks.devices.upsert).toHaveBeenCalledExactlyOnceWith({ where: { token: "ExpoPushToken[device_one]" }, create: { token: "ExpoPushToken[device_one]", customerId: "customer-1" }, update: { customerId: "customer-1" } });
  });
  it("scopes logout device removal to the current customer", async () => {
    expect((await DELETE(deviceRequest("DELETE", "ExpoPushToken[device_one]"))).status).toBe(200);
    expect(mocks.devices.deleteMany).toHaveBeenCalledExactlyOnceWith({ where: { token: "ExpoPushToken[device_one]", customerId: "customer-1" } });
  });
  it.each([null, "", "arbitrary-device", "ExpoPushToken[bad space]", 10])("rejects malformed tokens: %s", async (token) => {
    expect((await POST(deviceRequest("POST", token))).status).toBe(400);
    expect(mocks.devices.upsert).not.toHaveBeenCalled();
  });
  it("rejects unauthenticated device registration", async () => {
    mocks.requireCustomer.mockRejectedValue(new Error("Não autorizado"));
    expect((await POST(deviceRequest("POST", "ExpoPushToken[device_one]"))).status).toBe(401);
    expect(mocks.devices.upsert).not.toHaveBeenCalled();
  });
});
