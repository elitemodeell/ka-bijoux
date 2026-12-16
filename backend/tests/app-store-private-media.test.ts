import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import sharp from "sharp";
const m = vi.hoisted(() => ({ customer: vi.fn(), db: { ageVerification: { findUnique: vi.fn() }, product: { findFirst: vi.fn() }, adultMedia: { findUnique: vi.fn() } }, download: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: m.db }));
vi.mock('@/lib/adult-gallery-approval',()=>({approvedAdultPhoto:async()=>true}));
vi.mock("@/lib/auth", () => ({ getCustomerFromRequest: m.customer }));
vi.mock("@/lib/supabase", () => ({ supabaseAdmin: { storage: { from: () => ({ download: m.download }) } } }));
import { GET } from "../app/api/app-store/adult-media/[id]/route";
import { appStoreHandler } from "../lib/distribution-context";
import { assertAdultPurchase } from "../lib/adult-access";
const product = { id: "p", contentClassification: "ADULT_PRODUCT", category: { slug: "sex-shop" } };
const req = () => new NextRequest("https://kabijoux.com.br/api/app-store/adult-media/p~gallery~hash?w=256", { headers: { authorization: "Bearer fixture", "x-ka-reviewed-catalog": "reviewed-v1" } });
const props = { params: Promise.resolve({ id: "p~gallery~hash" }) };
beforeEach(async () => {
  vi.clearAllMocks(); vi.stubEnv("ADULT_CATALOG_ENABLED", "false"); vi.stubEnv("ADULT_MEDIA_PRIVATE_READY", "false");
  m.customer.mockResolvedValue({ id: "owner" });
  m.db.ageVerification.findUnique.mockResolvedValue({ status: "VERIFIED", verifiedAt: new Date(Date.now() - 1000), validUntil: new Date(Date.now() + 60000) });
  m.db.product.findFirst.mockResolvedValue({ id: "p" });
  m.db.adultMedia.findUnique.mockResolvedValue({ id: "p~gallery~hash", productId: "p", sourceRetiredAt: new Date(), bucket: "adult-products-private", objectPath: "private/path" });
  const png = await sharp({ create: { width: 600, height: 400, channels: 3, background: "#fff" } }).png().toBuffer();
  m.download.mockResolvedValue({ data: new Blob([new Uint8Array(png)], { type: "image/png" }), error: null });
});
describe("private iOS media and purchase boundaries with web gates closed", () => {
  it("streams a bounded image only after proof and product approval", async () => {
    const response = await GET(req(), props);
    expect(response.status).toBe(200); expect(response.headers.get("content-type")).toBe("image/webp");
    expect(response.headers.get("cache-control")).toContain("no-store");
    const meta = await sharp(Buffer.from(await response.arrayBuffer())).metadata(); expect(meta.width).toBe(256);
    expect(m.db.product.findFirst.mock.calls[0][0].where).toMatchObject({ AND: [expect.objectContaining({ appStoreStatus: "PLAY_ALLOWED" }), expect.objectContaining({ id: "p" })] });
    expect(m.download).toHaveBeenCalledTimes(1);
  });
  it.each(["EXPIRED", "REVOKED", "UNDERAGE", "PENDING"])("denies %s before storage access", async status => {
    m.db.ageVerification.findUnique.mockResolvedValue({ status });
    expect((await GET(req(), props)).status).toBe(403); expect(m.download).not.toHaveBeenCalled();
  });
  it("denies a withdrawn product despite an old valid media URL", async () => {
    m.db.product.findFirst.mockResolvedValue(null);
    expect((await GET(req(), props)).status).toBe(404); expect(m.download).not.toHaveBeenCalled();
  });
  it("denies original media whose public source has not been retired", async () => {
    m.db.adultMedia.findUnique.mockResolvedValue({ productId: "p", bucket: "adult-products-private", sourceRetiredAt: null });
    expect((await GET(req(), props)).status).toBe(404); expect(m.download).not.toHaveBeenCalled();
  });
  it("returns no fallback image during storage failure", async () => {
    m.download.mockResolvedValue({ data: null, error: new Error("fixture unavailable") });
    expect((await GET(req(), props)).status).toBe(404);
  });
  it("allows the same reviewed owner to buy without opening the web catalogue", async () => {
    await appStoreHandler(async () => { await expect(assertAdultPurchase("owner", [product])).resolves.toBeUndefined(); })(req());
    expect(process.env.ADULT_CATALOG_ENABLED).toBe("false");
  });
  it("does not transfer proof to a different customer at purchase", async () => {
    await appStoreHandler(async () => { await expect(assertAdultPurchase("other", [product])).rejects.toMatchObject({ code: "ADULT_ACCESS_REQUIRED" }); })(req());
  });
  it("rechecks revocation and per-product approval at purchase", async () => {
    await appStoreHandler(async () => {
      m.db.product.findFirst.mockResolvedValue(null);
      await expect(assertAdultPurchase("owner", [product])).rejects.toMatchObject({ code: "CATALOG_ITEM_UNAVAILABLE" });
      m.db.ageVerification.findUnique.mockResolvedValue({ status: "REVOKED" });
      await expect(assertAdultPurchase("owner", [product])).rejects.toMatchObject({ code: "ADULT_ACCESS_REQUIRED" });
    })(req());
  });
});
