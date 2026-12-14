import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const db = vi.hoisted(() => ({ product: { findFirst: vi.fn() }, ageVerification: { findUnique: vi.fn() }, adultWebSession: { findUnique: vi.fn() } }));
const authenticate = vi.hoisted(() => vi.fn());
vi.mock("@/lib/prisma", () => ({ prisma: db }));
vi.mock("@/lib/auth", () => ({ getCustomerFromRequest: authenticate }));
import { canReadAdult, guardProduct, assertAdultPurchase, privateResponse, approvedAdultProduct } from "../lib/adult-access";
import { NextResponse } from "next/server";

describe("server adult authorization", () => {
  beforeEach(() => {
    vi.stubEnv("ADULT_CATALOG_ENABLED", "true"); vi.stubEnv("ADULT_MEDIA_PRIVATE_READY", "true");
    authenticate.mockResolvedValue({ id: "customer", name: "Cliente", email: "test@example.test" });
    db.ageVerification.findUnique.mockResolvedValue(null);
    db.product.findFirst.mockResolvedValue(null);
  });
  const request = () => new NextRequest("https://kabijoux.com.br/api/products?line=all", { headers: { authorization: "Bearer access", "x-ka-platform": "IOS" } });
  it("blocks visitors and a forged platform header", async () => {
    expect(await canReadAdult(new NextRequest("https://kabijoux.com.br"))).toBe(false);
    authenticate.mockResolvedValue(null);
    expect(await canReadAdult(request())).toBe(false);
  });
  it.each([null, { status: "PENDING" }, { status: "UNDERAGE" }, { status: "REVOKED" }, { status: "VERIFIED", verifiedAt: new Date(0), validUntil: new Date(0) }])("blocks invalid evidence %j", async evidence => {
    db.ageVerification.findUnique.mockResolvedValue(evidence);
    expect(await canReadAdult(request())).toBe(false);
    expect((await guardProduct(request(), { category: { slug: "sex-shop" } }))?.status).toBe(403);
  });
  it("allows a verified adult, then immediately observes revocation", async () => {
    db.ageVerification.findUnique.mockResolvedValue({ status: "VERIFIED", verifiedAt: new Date(Date.now()-1000), validUntil: new Date(Date.now()+60_000) });
    expect(await canReadAdult(request())).toBe(true);
    db.ageVerification.findUnique.mockResolvedValue({ status: "REVOKED" });
    expect(await canReadAdult(request())).toBe(false);
  });
  it("fails closed on database failure", async () => {
    db.ageVerification.findUnique.mockRejectedValue(new Error("offline"));
    expect(await canReadAdult(request())).toBe(false);
  });
  it("does not require age verification for a general purchase", async () => {
    await expect(assertAdultPurchase("customer", [{ name: "Brinco", category: { slug: "bijuterias" } }])).resolves.toBeUndefined();
    expect(db.ageVerification.findUnique).not.toHaveBeenCalled();
  });
  it("blocks a mixed cart before payment", async () => {
    await expect(assertAdultPurchase("customer", [{ name: "Brinco" }, { category: { slug: "sex-shop" } }])).rejects.toMatchObject({ status: 403, code: "ADULT_ACCESS_REQUIRED" });
  });
  it("requires current product and category approval even for a verified adult", async () => {
    db.ageVerification.findUnique.mockResolvedValue({ status: "VERIFIED", verifiedAt: new Date(Date.now()-1000), validUntil: new Date(Date.now()+60_000) });
    const p = { id: "adult", category: { slug: "sex-shop" } };
    expect((await guardProduct(request(), p))?.status).toBe(403);
    await expect(assertAdultPurchase("customer", [p])).rejects.toMatchObject({ code: "CATALOG_ITEM_UNAVAILABLE", status: 403 });
    expect(db.product.findFirst.mock.calls[0][0].where.AND[1]).toMatchObject({ policyReviewStatus: "APPROVED", category: { is: { policyReviewStatus: "APPROVED" } } });
    db.product.findFirst.mockResolvedValue({ id: "adult" });
    expect(await guardProduct(request(), p)).toBeNull();
    await expect(assertAdultPurchase("customer", [p])).resolves.toBeUndefined();
    db.product.findFirst.mockResolvedValue(null);
    expect((await guardProduct(request(), p))?.status).toBe(403);
  });
  it("fails closed for missing product identity or an unavailable approval lookup", async () => {
    expect(await approvedAdultProduct()).toBe(false);
    expect(db.product.findFirst).not.toHaveBeenCalled();
    db.product.findFirst.mockRejectedValue(new Error("offline"));
    expect(await approvedAdultProduct("adult")).toBe(false);
  });
  it("private responses cannot be reused by shared caches", () => {
    const response = privateResponse(NextResponse.json({ allowed: true }));
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    expect(response.headers.get("Vary")).toContain("Authorization");
  });
});
