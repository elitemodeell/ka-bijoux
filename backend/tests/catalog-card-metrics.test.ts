import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ reviews: vi.fn(), sales: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { review: { groupBy: mocks.reviews }, orderItem: { groupBy: mocks.sales } } }));
import { catalogCardMetrics } from "@/lib/catalog-card-metrics";

describe("métricas comerciais reais em lote", () => {
  beforeEach(() => vi.clearAllMocks());
  it("executa dois agregados por página, não por produto", async () => {
    mocks.reviews.mockResolvedValue([{ productId: "p1", _avg: { rating: 4.5 }, _count: { _all: 2 } }]);
    mocks.sales.mockResolvedValue([{ productId: "p1", _sum: { quantity: 3 } }]);
    const result = await catalogCardMetrics(["p1", "p2"]);
    expect(result.get("p1")).toEqual({ rating: 4.5, reviewCount: 2, sold: 3 });
    expect(mocks.reviews).toHaveBeenCalledTimes(1);
    expect(mocks.sales).toHaveBeenCalledTimes(1);
    expect(mocks.reviews.mock.calls[0][0].where.approved).toBe(true);
    expect(mocks.sales.mock.calls[0][0].where.order.payment.status).toBe("PAGO");
  });
  it("aplica a política Google Play também aos agregados de avaliações", async () => {
    mocks.reviews.mockResolvedValue([]); mocks.sales.mockResolvedValue([]);
    await catalogCardMetrics(["p1"], true);
    expect(JSON.stringify(mocks.reviews.mock.calls[0][0].where)).toContain("GOOGLE_PLAY");
    expect(JSON.stringify(mocks.reviews.mock.calls[0][0].where)).toContain("PLAY_ALLOWED");
  });
  it("não fabrica números se a consulta opcional falhar", async () => {
    mocks.reviews.mockRejectedValue(new Error("offline")); mocks.sales.mockResolvedValue([]);
    expect((await catalogCardMetrics(["p1"])).size).toBe(0);
  });
});
