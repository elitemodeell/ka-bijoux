import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import ts from "typescript";

function harness(stock = 5, review = false) {
  const sale = vi.fn(() => null);
  const product = { id: "one", name: "Produto cadastrado", slug: "produto", description: "Cadastro", sku: "3104000004710", blingId: "16665981290", price: 12, promotionalPrice: null, stock, purchaseMode: review ? "REVIEW" : null, category: { name: "Sex Shop", slug: "sex-shop" }, subcategory: null, images: [{ url: "registered-private-source" }], variations: [] };
  const findMany = vi.fn(async (_args: any) => [product]);
  const dependencies: Record<string, any> = {
    "@/lib/adult-policy": { isRestrictedProduct: () => true },
    "@/lib/adult-media": { privateAdultMedia: async (rows: any[]) => rows.map(p => ({ ...p, images: [{url:'/api/adult/media/one'}] })) },
    "@/lib/adult-storefront": { adultWebProductWhere: () => ({ policyReviewStatus: "APPROVED", stock: { gt: 0 } }) },
    "@/lib/prisma": { prisma: { product: { findMany, count:async()=>stock>0?1:0 } } },
    "@/lib/catalog": { CATALOG_CATEGORIES: [], MOCK_PRODUCTS: [], getPublicCategoryName: (c: any) => c.name },
    "@/lib/bling-catalog": { findBlingProductForSource: () => ({ blingId: "stale-snapshot-id", stock: 0 }), isAdultImageUrl: () => true },
    "@/lib/product-line": { getProductCatalogLine: () => "adult", matchesCatalogLine: () => true },
    "@/lib/catalog-storefront-eligibility": { saleReadyProduct: sale, variationsShareSkuInventory: () => false },
    "@/lib/catalog-purchase-mode": { catalogPurchaseBlocked: (mode: string) => mode === "REVIEW" },
  };
  const module = { exports: {} as any };
  const source = readFileSync(resolve(__dirname, "../components/loja/ProductListingPage.tsx"), "utf8") + "\nexport const testLiveProducts = getLiveProducts;";
  runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText, { module, exports: module.exports, require: (key: string) => dependencies[key] ?? {}, setTimeout: () => 0 });
  return { run: () => module.exports.testLiveProducts({ sort: "recent", catalogLine: "adult", page: 1 }), sale, findMany };
}
describe("adult listing uses reconciled identity and stock", () => {
  it("keeps real database stock when the historic JSON has zero stock and a different ID", async () => {
    const h = harness(), result = await h.run();
    expect(result.products).toHaveLength(1); expect(result.products[0]).toMatchObject({ stock: 5, blingId: "16665981290", price: 12, image: "/api/adult/media/one" });
    expect(h.sale).not.toHaveBeenCalled();
    expect(h.findMany.mock.calls[0][0].where.AND).toContainEqual(expect.objectContaining({ policyReviewStatus: "APPROVED", stock: { gt: 0 } }));
    expect(h.findMany.mock.calls[0][0]).toMatchObject({skip:0,take:24});
  });
  it.each([[0, false], [5, true]])("never offers zero-stock or purchase-review rows (%s/%s)", async (stock, review) => { expect((await harness(stock as number, review as boolean).run()).products).toHaveLength(0); });
});
