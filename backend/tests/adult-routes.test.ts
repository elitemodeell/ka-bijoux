import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const mocks = vi.hoisted(() => ({
  prisma: { product: { findFirst: vi.fn() }, productVariation: { findMany: vi.fn() }, review: { findMany: vi.fn() }, ageVerification: { findUnique: vi.fn() }, adultMedia: { findUnique: vi.fn(), findMany: vi.fn() } },
  customer: vi.fn(), download: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));
vi.mock('@/lib/adult-gallery-approval',()=>({approvedAdultGalleryUrls:async()=>new Set(['/api/adult/media/private']),approvedAdultPhoto:async(_p:string,id:string)=>id==='private'}));
vi.mock("@/lib/auth", () => ({ getCustomerFromRequest: mocks.customer, requireAdminPermission: vi.fn().mockRejectedValue(new Error("denied")), requireAdmin: vi.fn().mockRejectedValue(new Error("denied")) }));
vi.mock("@/lib/supabase", () => ({ supabaseAdmin: { storage: { from: () => ({ download: mocks.download }) } } }));
vi.mock("@/lib/catalog-photo", () => ({ belongsToCatalogGallery: vi.fn() }));
import { GET as reviews } from "../app/api/products/[id]/reviews/route";
import { GET as variations } from "../app/api/products/[id]/variations/route";
import { GET as media } from "../app/api/adult/media/[id]/route";
import { privateAdultMedia } from "../lib/adult-media";
import { hashSecret } from "../lib/adult-access";
import { isRestrictedAsset } from "../lib/restricted-asset";

describe("direct APIs and restricted media", () => {
  const req = () => new NextRequest("https://kabijoux.com.br/api/products/known/reviews", { headers:{authorization:"Bearer access"} });
  const params = { params:Promise.resolve({id:"known"}) };
  beforeEach(() => {
    vi.stubEnv("ADULT_CATALOG_ENABLED","true");vi.stubEnv("ADULT_MEDIA_PRIVATE_READY","true");
    mocks.prisma.product.findFirst.mockResolvedValue({id:"known",name:"Produto",category:{slug:"sex-shop"}});
    mocks.customer.mockResolvedValue({id:"customer"});mocks.prisma.ageVerification.findUnique.mockResolvedValue(null);
    mocks.prisma.review.findMany.mockResolvedValue([]);mocks.prisma.productVariation.findMany.mockResolvedValue([]);
  });
  it.each([reviews,variations])("denies direct child resources before reading them", async handler => {
    expect((await handler(req(),params)).status).toBe(403);
    expect(mocks.prisma.review.findMany).not.toHaveBeenCalled(); expect(mocks.prisma.productVariation.findMany).not.toHaveBeenCalled();
  });
  it("allows general product reviews without adult evidence", async () => {
    mocks.prisma.product.findFirst.mockResolvedValue({name:"Brinco",category:{slug:"bijuterias"}});
    expect((await reviews(req(),params)).status).toBe(200);
    expect(mocks.prisma.ageVerification.findUnique).not.toHaveBeenCalled();
  });
  it("does not download a protected image for an unverified account", async () => {
    expect((await media(req(),params)).status).toBe(403); expect(mocks.download).not.toHaveBeenCalled();
  });
  it("serves a retired-origin private image to a verified adult without public caching", async () => {
    mocks.prisma.ageVerification.findUnique.mockResolvedValue({status:"VERIFIED",verifiedAt:new Date(Date.now()-1000),validUntil:new Date(Date.now()+60_000)});
    mocks.prisma.adultMedia.findUnique.mockResolvedValue({id:'private',productId:"known",bucket:"adult-products-private",objectPath:"safe.webp",sourceRetiredAt:new Date()});
    mocks.download.mockResolvedValue({data:new Blob([new Uint8Array([1,2])],{type:"image/webp"}),error:null});
    const response=await media(req(),params);expect(response.status).toBe(200);expect(response.headers.get("Cache-Control")).toContain("no-store");expect(response.headers.get("Content-Type")).toBe("image/webp");
  });
  it("never forwards legacy public URLs or unmigrated variant filenames", async () => {
    mocks.prisma.adultMedia.findMany.mockResolvedValue([{id:"private",sourceHash:hashSecret("https://storage.test/private.webp")}]);
    const data=await privateAdultMedia({name:"Produto",image:"https://storage.test/private.webp",variants:[{imageFile:"legacy.png"}],images:[{url:"https://storage.test/unmigrated.png"}]});
    expect(data.image).toBe("/api/adult/media/private");expect(data.variants[0].imageFile).toBeNull();expect(data.images).toEqual([]);
  });
  it("denies private bytes when a verified customer requests a pending/withdrawn product", async () => {
    mocks.prisma.ageVerification.findUnique.mockResolvedValue({status:"VERIFIED",verifiedAt:new Date(Date.now()-1000),validUntil:new Date(Date.now()+60_000)});
    mocks.prisma.adultMedia.findUnique.mockResolvedValue({productId:"pending",bucket:"adult-products-private",objectPath:"pending.webp",sourceRetiredAt:new Date()});
    mocks.prisma.product.findFirst.mockResolvedValue(null);
    expect((await media(req(),params)).status).toBe(403);
    expect(mocks.download).not.toHaveBeenCalled();
  });
  it("blocks known static paths and public image optimization bypasses", () => {
    expect(isRestrictedAsset(new URL("https://kabijoux.com.br/uploads/products/vibrador.png"))).toBe(true);
    expect(isRestrictedAsset(new URL("https://kabijoux.com.br/_next/image?url="+encodeURIComponent("/api/adult/media/private")))).toBe(true);
    expect(isRestrictedAsset(new URL("https://kabijoux.com.br/images/brand/ka-bijoux-logo-header-320.png"))).toBe(false);
    expect(isRestrictedAsset(new URL("https://kabijoux.com.br/uploads/products/brinco-dourado.png"))).toBe(false);
  });
});
