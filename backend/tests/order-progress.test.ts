import { describe, expect, it } from "vitest";
import { getOrderDeliveryEstimate, getOrderProgress } from "../../mobile/lib/order-progress";

describe("customer order tracking", () => {
  it.each([
    ["RETIRADA", "PRONTO_PARA_RETIRADA", "Pronto para retirada", "Retirado na loja"],
    ["MOTOTAXI", "SAIU_PARA_ENTREGA", "Saiu para entrega", "Entregue"],
    ["CORREIOS", "ENVIADO_CORREIOS", "Enviado pelos Correios", "Entregue"],
  ])("shows the correct stages for %s", (shippingType, status, dispatch, delivered) => {
    const progress = getOrderProgress({ shippingType, status });
    const current = progress.findIndex(p => p.state === "current");
    expect(progress[current].label).toBe(dispatch);
    expect(progress.at(-1)?.label).toBe(delivered);
    expect(progress.filter(p => p.state === "current")).toHaveLength(1);
    expect(progress.at(-1)?.state).toBe("pending");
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
  it("shows unrecorded legacy phases without pretending they happened", () => {
    const progress = getOrderProgress({ shippingType: "CORREIOS", status: "ENTREGUE", statusHistory: [{ status: "PAGAMENTO_APROVADO" }, { status: "ENVIADO_CORREIOS" }, { status: "ENTREGUE" }] });
    expect(progress.find(p => p.statuses.includes("EMBALADO"))?.state).toBe("unrecorded");
    expect(progress.find(p => p.statuses.includes("SAIU_PARA_ENTREGA"))?.state).toBe("unrecorded");
    expect(progress.find(p => p.statuses.includes("ENVIADO_CORREIOS"))?.state).toBe("complete");
  });
});
