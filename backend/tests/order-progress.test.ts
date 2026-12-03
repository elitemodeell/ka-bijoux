import { describe, expect, it } from "vitest";
import { getOrderDeliveryEstimate, getOrderProgress } from "../../mobile/lib/order-progress";

describe("customer order tracking", () => {
  it.each([
    ["RETIRADA", "PRONTO_PARA_RETIRADA", "Pronto para retirada", "Retirado na loja"],
    ["MOTOTAXI", "SAIU_PARA_ENTREGA", "Saiu para entrega", "Entregue"],
    ["CORREIOS", "ENVIADO_CORREIOS", "Enviado pelos Correios", "Entregue"],
  ])("shows the correct stages for %s", (shippingType, status, dispatch, delivered) => {
    const progress = getOrderProgress({ shippingType, status });
    expect(progress.map((p) => p.state)).toEqual(["complete", "complete", "complete", "current", "pending"]);
    expect(progress[3].label).toBe(dispatch);
    expect(progress[4].label).toBe(delivered);
  });
  it.each(["CANCELADO", "REEMBOLSADO", "FALHA_NO_PAGAMENTO"])("does not present %s as a normal delivery phase", (status) => {
    expect(getOrderProgress({ shippingType: "CORREIOS", status })).toEqual([]);
  });
  it("keeps the quoted delivery estimate visible after delivery", () => {
    expect(getOrderDeliveryEstimate({ shippingType: "CORREIOS", status: "ENTREGUE", shippingEstimatedDays: 7 })).toBe("7 dias úteis");
    expect(getOrderDeliveryEstimate({ shippingType: "MOTOTAXI", status: "EM_SEPARACAO", shippingEstimatedDays: 1 })).toBe("1 dia útil");
  });
  it.each([undefined, null, 0, -1, 1.5])("never invents a missing or invalid estimate: %s", (shippingEstimatedDays) => {
    expect(getOrderDeliveryEstimate({ shippingType: "CORREIOS", status: "EM_SEPARACAO", shippingEstimatedDays })).toBeNull();
  });
  it("does not call pickup a shipping deadline", () => {
    expect(getOrderDeliveryEstimate({ shippingType: "RETIRADA", status: "PRONTO_PARA_RETIRADA", shippingEstimatedDays: 0 })).toBeNull();
  });
});
