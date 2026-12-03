import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import { CheckoutError } from "@/lib/checkout/domain";
const mocks = vi.hoisted(() => ({ settings: vi.fn(), item: vi.fn(), calculate: vi.fn(), limit: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { storeSettings: { findFirst: mocks.settings } } }));
vi.mock("@/lib/ratelimit", () => ({ rateLimit: mocks.limit }));
vi.mock("@/lib/shipping", () => ({ calculateShipping: mocks.calculate }));
vi.mock("@/lib/checkout/direct-selection", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/checkout/direct-selection")>(), readDirectSelection: mocks.item,
}));
import { POST } from "@/app/api/mobile/shipping/estimate/route";
const body = { zipCode: "35680-000", selection: { productId: "public-product", quantity: 1 } };
const request = (payload: unknown = body) => new NextRequest("https://kabijoux.com.br/api/mobile/shipping/estimate", { method: "POST", body: JSON.stringify(payload) });
describe("consulta pública de entrega por produto", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.limit.mockResolvedValue(null);
    mocks.settings.mockResolvedValue({ correiosEnabled: true, mototaxiEnabled: true, storePickupEnabled: true, mototaxiPrice: 10, storeZipCode: "35680000", shippingHandlingDays: 2 });
    mocks.item.mockResolvedValue({ quantity: 1, unitPrice: 24, product: { weight: 0.2, height: 5, width: 10, length: 15 } });
    mocks.calculate.mockResolvedValue([{ id: "pickup", name: "Retirada na loja", price: 0, available: true }]);
  });
  it("usa catálogo e calculador reais, sem ler carrinho ou criar pedido", async () => {
    const result = await POST(request());
    expect(result.status).toBe(200);
    expect(result.headers.get("Cache-Control")).toBe("private, no-store");
    expect(mocks.item).toHaveBeenCalledWith(expect.anything(), body.selection);
    expect(mocks.calculate).toHaveBeenCalledWith("35680000", [{ weight: 0.2, height: 5, width: 10, length: 15, quantity: 1, declaredValue: 24 }], expect.objectContaining({ correiosEnabled: true, handlingDays: 2 }));
    expect(await result.json()).toMatchObject({ data: { estimate: true, quantity: 1, options: [{ id: "pickup", price: 0 }] } });
  });
  it.each([
    { ...body, zipCode: "123" },
    { ...body, price: 0 },
    { ...body, selection: { ...body.selection, quantity: 0 } },
    { ...body, selection: { ...body.selection, customerId: "other-customer" } },
  ])("rejeita CEP, quantidade ou dados comerciais manipulados", async (payload) => {
    expect((await POST(request(payload))).status).toBe(422);
    expect(mocks.calculate).not.toHaveBeenCalled();
  });
  it("preserva a recusa de produto sem estoque/foto/opção válida", async () => {
    mocks.item.mockRejectedValue(new CheckoutError("Produto indisponível.", 404, "CATALOG_ITEM_UNAVAILABLE"));
    expect((await POST(request())).status).toBe(404);
    expect(mocks.calculate).not.toHaveBeenCalled();
  });
  it("não inventa frete quando o provedor falha", async () => {
    mocks.calculate.mockRejectedValue(new Error("provider down"));
    expect((await POST(request())).status).toBe(503);
  });
  it("aplica rate limit antes de acessar catálogo ou provedor", async () => {
    mocks.limit.mockResolvedValue(NextResponse.json({ error: "Aguarde" }, { status: 429 }));
    expect((await POST(request())).status).toBe(429);
    expect(mocks.item).not.toHaveBeenCalled();
    expect(mocks.calculate).not.toHaveBeenCalled();
  });
});
