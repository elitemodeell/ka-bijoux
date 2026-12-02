import { expect, it } from "vitest";
import { projectAdminOrder } from "@/lib/admin-order-projection";
it("never returns internal order/payment fields or financial values to unauthorized staff", () => {
  const projected = projectAdminOrder({ id: "order-1", total: "189.90", checkoutIdempotencyKey: "internal", checkoutRequestHash: "secret", payment: { method: "PIX", status: "PAGO", gatewayData: "sensitive", pixCode: "sensitive" }, items: [{ quantity: 3, unitPrice: "63.30", totalPrice: "189.90", product: { costPrice: 30 } }], customer: { name: "Cliente", email: "private@example.invalid" } }, { role: "EMPLOYEE", permissions: ["orders.view"] });
  const serialized = JSON.stringify(projected);
  expect(projected.total).toBeNull(); expect(projected.items?.[0].unitPrice).toBeNull();
  expect(serialized).not.toMatch(/internal|secret|sensitive|costPrice|private@example/);
  expect(projected.payment).toEqual({ method: "PIX", status: "PAGO" });
});
