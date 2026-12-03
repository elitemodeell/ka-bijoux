import { describe, expect, it } from "vitest";
import { ongoingCustomerOrders, readCustomerOrders, type CustomerOrder } from "../../mobile/lib/customer-orders";

const pending: CustomerOrder = { id: "pending", customerId: "owner", orderNumber: "KA-PENDING", status: "AGUARDANDO_PAGAMENTO", total: 22, shippingType: "MOTOTAXI", createdAt: "2026-12-03T12:00:00Z", items: [{ productName: "Suporte" }], payment: { status: "AGUARDANDO" } };
describe("customer order history", () => {
  it.each([undefined, null, {}, { orders: [] }, { error: "offline" }])("never treats invalid response %s as an empty history", value => {
    expect(() => readCustomerOrders(value, "owner")).toThrow();
  });
  it("accepts a genuinely empty history and includes unpaid orders", () => {
    expect(readCustomerOrders([], "owner")).toEqual([]);
    expect(readCustomerOrders([pending], "owner")[0].status).toBe("AGUARDANDO_PAGAMENTO");
    expect(ongoingCustomerOrders([pending])).toHaveLength(1);
  });
  it("rejects cached orders from a different account", () => {
    expect(() => readCustomerOrders([pending], "another-account")).toThrow();
  });
  it("puts the paid purchase ahead of a newer unpaid attempt without deleting either order", () => {
    const paid = { ...pending, id: "paid", status: "EM_SEPARACAO", createdAt: "2026-12-03T10:00:00Z", payment: { status: "PAGO" } };
    expect(ongoingCustomerOrders([pending, paid]).map(p => p.id)).toEqual(["paid", "pending"]);
    expect(ongoingCustomerOrders([{ ...paid, status: "ENTREGUE" }, { ...pending, status: "PAGAMENTO_EXPIRADO" }])).toEqual([]);
  });
});
