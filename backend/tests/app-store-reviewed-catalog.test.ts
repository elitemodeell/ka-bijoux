import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const auth = vi.hoisted(() => ({ customer: vi.fn(), evidence: vi.fn() }));
const db = vi.hoisted(() => ({ $queryRaw: vi.fn() }));
vi.mock("@/lib/adult-access", () => ({ adultCustomer: auth.customer, hasAdultEvidence: auth.evidence }));
vi.mock("@/lib/prisma", () => ({ prisma: db }));
import { appStoreHandler, hasReviewedAppStoreAccess, reviewedAppStoreCustomerId } from "../lib/distribution-context";
import { appStoreCatalogHandler } from "../lib/fresh-catalog-cache";
import { isGooglePlayEligibleRecord, googlePlayProductWhere } from "../lib/google-play-distribution";
import { mapAppStoreMedia } from "../lib/app-store-private-media";
const reviewed = { active: true, distributionChannels: ["APP_STORE"], appStoreStatus: "PLAY_ALLOWED", contentClassification: "ADULT_PRODUCT", policyReviewStatus: "APPROVED" } as const;
const product = () => ({ ...reviewed, distributionChannels: [...reviewed.distributionChannels], name: "Produto revisado", publicationStatus: "PUBLISHED", category: { ...reviewed, distributionChannels: [...reviewed.distributionChannels], slug: "sex-shop" } });
const request = (headers: Record<string,string> = { "x-ka-reviewed-catalog": "reviewed-v1" }) => new NextRequest("https://kabijoux.com.br/api/app-store/products", { headers });
beforeEach(() => { vi.clearAllMocks(); auth.customer.mockResolvedValue({ id: "verified-owner" }); auth.evidence.mockResolvedValue(true); db.$queryRaw.mockResolvedValue([{ revision: "a".repeat(64) }]); });
describe("server-authorized iOS selection", () => {
  it("does not grant access from a request header without authentication", async () => {
    auth.customer.mockResolvedValue(null);
    await appStoreHandler(async () => { expect(hasReviewedAppStoreAccess()).toBe(false); expect(isGooglePlayEligibleRecord(product())).toBe(false); })(request());
    expect(auth.evidence).not.toHaveBeenCalled();
  });
  it.each(["EXPIRED", "REVOKED", "UNDERAGE", "UNVERIFIED"])("keeps %s evidence closed", async () => {
    auth.evidence.mockResolvedValue(false);
    await appStoreHandler(async () => { expect(hasReviewedAppStoreAccess()).toBe(false); expect(isGooglePlayEligibleRecord(product())).toBe(false); })(request());
  });
  it("accepts only a separately approved product, category and subcategory", async () => {
    await appStoreHandler(async () => {
      expect(reviewedAppStoreCustomerId()).toBe("verified-owner");
      expect(isGooglePlayEligibleRecord(product())).toBe(true);
      for (const patch of [{ policyReviewStatus: "REVIEW_REQUIRED" }, { appStoreStatus: "PLAY_BLOCKED" }, { contentClassification: "SEXUALLY_EXPLICIT" }, { active: false }, { publicationStatus: "HIDDEN" }, { purchaseMode: "REVIEW" }]) expect(isGooglePlayEligibleRecord({ ...product(), ...patch } as any)).toBe(false);
      expect(isGooglePlayEligibleRecord({ ...product(), category: { ...product().category, appStoreStatus: "PLAY_REVIEW_REQUIRED" } } as any)).toBe(false);
      expect(isGooglePlayEligibleRecord({ ...product(), subcategory: { ...product().category, policyReviewStatus: "BLOCKED" } } as any)).toBe(false);
      const sql = JSON.stringify(googlePlayProductWhere());
      for (const required of ["APP_STORE", "PUBLISHED", "ADULT_PRODUCT", "stock", "price", "gt"]) expect(sql).toContain(required);
    })(request());
    expect(hasReviewedAppStoreAccess()).toBe(false);
    expect(isGooglePlayEligibleRecord(product())).toBe(false); // Android remains closed.
  });
  it("does not reinterpret ordinary public requests as age-authorized", async () => {
    await appStoreHandler(async () => expect(hasReviewedAppStoreAccess()).toBe(false))(request({ authorization: "Bearer any" }));
    expect(auth.customer).not.toHaveBeenCalled();
  });
  it("never shares age-authorized bytes with anonymous or other owners", async () => {
    const load = vi.fn(async () => Response.json({ owner: reviewedAppStoreCustomerId(), media: "/api/adult/media/one~gallery~hash" }));
    const handler = appStoreCatalogHandler(load);
    const a = await handler(request());
    auth.customer.mockResolvedValue({ id: "second-owner" });
    const b = await handler(request());
    auth.customer.mockResolvedValue(null);
    const c = await handler(request());
    expect((await a.json()).owner).toBe("verified-owner");
    expect((await b.json()).owner).toBe("second-owner");
    expect((await c.json()).owner).toBe(null);
    expect(load).toHaveBeenCalledTimes(3);
    expect(db.$queryRaw).toHaveBeenCalledTimes(1); // only public request uses shared revision cache
    expect(a.headers.get("cache-control")).toContain("no-store");
  });
  it("canonicalizes only owned proxy route syntax, never a third-party URL", async () => {
    expect(mapAppStoreMedia({ photo: "/api/app-store/adult-media/p~gallery~hash" }, "canonical")).toEqual({ photo: "/api/adult/media/p~gallery~hash" });
    expect(mapAppStoreMedia("https://evil.invalid/api/app-store/adult-media/p", "canonical")).toContain("evil.invalid");
    const wrapped = appStoreHandler(async (req: NextRequest) => Response.json(await req.json()));
    const response = await wrapped(new NextRequest(request().url, { method: "POST", headers: { "content-type": "application/json", "x-ka-reviewed-catalog": "reviewed-v1" }, body: JSON.stringify({ photo: "/api/app-store/adult-media/p~gallery~hash", policyReviewStatus: "APPROVED" }) }));
    expect(await response.json()).toEqual({ photo: "/api/app-store/adult-media/p~gallery~hash" });
  });
});
