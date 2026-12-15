import { getHomePresentation, HOME_BENEFITS, HOME_FINAL_CTA, HOME_QUICK_CATEGORIES } from "@/lib/home-content";
import { apiSuccess } from "@/lib/utils";
export const dynamic = "force-dynamic";
export const preferredRegion = "gru1";
// Bundled, reviewed general-store artwork only. No products, remote CMS,
// customer data, policy cache or age checks block this initial presentation.
export function GET() {
  const p = getHomePresentation(new Date(), {});
  return apiSuccess({ schemaVersion:2, presentationOnly:true, generatedAt:new Date().toISOString(),
    theme:{name:p.theme,seasonalDecoration:p.seasonalDecoration,logoUrl:p.logoUrl,storyLogoUrl:p.storyLogoUrl,headerColors:p.headerColors,ambientMusic:p.ambientMusic},
    announcements:p.announcements,banners:p.banners,campaign:p.campaign,
    quickCategories:HOME_QUICK_CATEGORIES.filter(c=>c.playAllowed),categories:[],stories:[],sections:[],reviews:[],benefits:HOME_BENEFITS,finalCta:HOME_FINAL_CTA });
}
