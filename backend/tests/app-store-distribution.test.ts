import { describe, expect, it } from "vitest";
import { appStoreHandler, mobileDistribution } from "../lib/distribution-context";
import { googlePlayProductWhere, isGooglePlayEligibleRecord } from "../lib/google-play-distribution";
import { mobileApiPrefix, canPersistHomeCatalog } from "../../mobile/lib/distribution";
import { ContentClassification, DistributionChannel, PlayStoreStatus, PolicyReviewStatus } from "@prisma/client";

describe("independent App Store distribution", () => {
  const product = { active:true, name:"Brinco", distributionChannels:[DistributionChannel.WEB_FULL,DistributionChannel.GOOGLE_PLAY], playStoreStatus:PlayStoreStatus.PLAY_ALLOWED, appStoreStatus:PlayStoreStatus.PLAY_REVIEW_REQUIRED, contentClassification:ContentClassification.GENERAL, policyReviewStatus:PolicyReviewStatus.APPROVED };
  it("uses separate native endpoints", () => { expect(mobileApiPrefix("ios")).toBe("/api/app-store"); expect(mobileApiPrefix("android")).toBe("/api/mobile"); });
  it("permits a separate validated public display cache on both platforms", () => {
    expect(canPersistHomeCatalog("ios")).toBe(true);
    expect(canPersistHomeCatalog("android")).toBe(true);
  });
  it("marks Apple responses uncacheable and ignores spoofed distribution headers", async () => {
    const wrapped=appStoreHandler(async (_request:Request) => new Response(mobileDistribution()));
    const result=await wrapped(new Request("https://test.invalid/api/app-store/products",{headers:{"x-ka-distribution":"WEB_FULL"}}));
    expect(await result.text()).toBe("APP_STORE");
    expect(result.headers.get("Cache-Control")).toBe("private, no-store");
    expect(result.headers.get("Vary")).toContain("Authorization");
  });
  it("never reuses a Play approval as an Apple approval", async () => {
    expect(isGooglePlayEligibleRecord(product)).toBe(true);
    await appStoreHandler(async () => { expect(isGooglePlayEligibleRecord(product)).toBe(false); expect(JSON.stringify(googlePlayProductWhere())).toContain("APP_STORE"); })();
  });
  it("accepts only individually approved nonrestricted content", async () => {
    await appStoreHandler(async () => {
      const approved={...product,distributionChannels:[DistributionChannel.APP_STORE],appStoreStatus:PlayStoreStatus.PLAY_ALLOWED};
      expect(isGooglePlayEligibleRecord(approved)).toBe(true);
      expect(isGooglePlayEligibleRecord({...approved,contentClassification:ContentClassification.ADULT_PRODUCT})).toBe(false);
      expect(isGooglePlayEligibleRecord({...approved,policyReviewStatus:PolicyReviewStatus.REVIEW_REQUIRED})).toBe(false);
      expect(isGooglePlayEligibleRecord({...approved,category:{...approved,slug:"sex-shop"}})).toBe(false);
    })();
  });
  it("isolates simultaneous requests and does not change the legacy mobile channel", async () => {
    const [apple,play]=await Promise.all([appStoreHandler(async()=>{await new Promise(r=>setTimeout(r,5));return mobileDistribution();})(), Promise.resolve(mobileDistribution())]);
    expect(apple).toBe("APP_STORE");expect(play).toBe("GOOGLE_PLAY");expect(mobileDistribution()).toBe("GOOGLE_PLAY");
  });
  it("requires separate approval of a populated Apple subcategory, including at purchase time", async () => {
    const approved = {...product, distributionChannels:[DistributionChannel.APP_STORE], appStoreStatus:PlayStoreStatus.PLAY_ALLOWED};
    await appStoreHandler(async () => {
      expect(isGooglePlayEligibleRecord({...approved, subcategory: {...approved, slug:'acessorios'}})).toBe(true);
      expect(isGooglePlayEligibleRecord({...approved, subcategory: {...product, slug:'acessorios'}})).toBe(false);
      expect(isGooglePlayEligibleRecord({...approved, subcategory: {...approved, slug:'acessorios', contentClassification:ContentClassification.ADULT_PRODUCT}})).toBe(false);
      expect(googlePlayProductWhere()).toMatchObject({OR:[{subcategoryId:null},{subcategory:{is:expect.objectContaining({appStoreStatus:PlayStoreStatus.PLAY_ALLOWED})}}]});
    })();
    expect(googlePlayProductWhere()).not.toHaveProperty('OR');
  });
});
