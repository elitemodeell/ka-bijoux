import { beforeEach, describe, expect, it, vi } from "vitest";
const db=vi.hoisted(()=>({
  $queryRaw:vi.fn(),
  category:{findMany:vi.fn()}, product:{groupBy:vi.fn()}, storyGroup:{findMany:vi.fn()},
  review:{findMany:vi.fn()}, storeSettings:{findFirst:vi.fn()},
}));
vi.mock("@/lib/prisma",()=>({prisma:db}));
vi.mock("@/lib/home-sections",()=>({
  getInitialHomeSections:async()=>({especialNatal:[],ofertasRelampago:[],achadinhos:[],novidades:[],maisVendidos:[],paraPresentes:[],belezaAutocuidado:[]}),
  getHomeSections:async()=>({especialNatal:[],ofertasRelampago:[],achadinhos:[],novidades:[],maisVendidos:[],paraPresentes:[],belezaAutocuidado:[]}),
  getLegacyIosChristmasFinds:async()=>[],
}));
import { GET as appleHome } from "@/app/api/app-store/home/route";
import { GET as playHome } from "@/app/api/mobile/home/route";

describe("App Store home end-to-end handler composition",()=>{
  let revision=0;
  beforeEach(()=>{
    vi.clearAllMocks();
    db.$queryRaw.mockResolvedValue([{revision:(++revision).toString(16).padStart(64,'0')}]);
    db.category.findMany.mockResolvedValue([]); db.product.groupBy.mockResolvedValue([]);
    db.storyGroup.findMany.mockResolvedValue([]); db.review.findMany.mockResolvedValue([]);
    db.storeSettings.findFirst.mockResolvedValue({homePresentation:{bannerUrls:["/fixtures/unreviewed-web-only.webp"]}});
  });
  it("keeps unreviewed CMS media out of Apple responses without changing the Play presentation",async()=>{
    const apple=await appleHome(new Request("https://test.invalid/api/app-store/home",{headers:{"x-ka-distribution":"WEB_FULL"}}));
    expect(apple.status).toBe(200);
    const body=JSON.stringify(await apple.json());
    expect(body).not.toContain("unreviewed-web-only");
    expect(body).not.toContain("Entrar no Sex Shop");
    expect(apple.headers.get("Cache-Control")).toBe("private, no-store");
    const categories=db.category.findMany.mock.calls[0][0].where.AND[0];
    expect(categories.distributionChannels.has).toBe("APP_STORE");
    expect(categories.appStoreStatus).toBe("PLAY_ALLOWED");
    expect(categories.policyReviewStatus).toBe("APPROVED");
    expect(JSON.stringify(db.product.groupBy.mock.calls[0][0].where)).toContain("APP_STORE");
    const play=await playHome(new Request("https://test.invalid/api/mobile/home"));
    expect(JSON.stringify(await play.json())).toContain("unreviewed-web-only");
    expect(db.category.findMany.mock.calls[1][0].where.AND[0].distributionChannels.has).toBe("GOOGLE_PLAY");
  });
  it("fails closed if the isolated backend schema is unavailable",async()=>{
    db.category.findMany.mockRejectedValue(new Error("synthetic schema unavailable"));
    vi.spyOn(console,"error").mockImplementation(()=>undefined);
    const response=await appleHome(new Request("https://test.invalid/api/app-store/home"));
    expect(response.status).toBe(500);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(JSON.stringify(await response.json())).not.toContain("unreviewed-web-only");
  });
  it("does not wait for stories, reviews or ignored CMS settings before the iOS catalogue",async()=>{
    db.storyGroup.findMany.mockReturnValue(new Promise(()=>{}));
    db.review.findMany.mockReturnValue(new Promise(()=>{}));
    const response=await appleHome(new Request('https://test.invalid/api/app-store/home?phase=catalogue'));
    const payload=(await response.json()).data;
    expect(payload.catalogPhase).toBe('catalogue');expect(payload.catalogCacheContract).toBe('app-store-fresh-v1');
    expect(payload.stories).toEqual([]);expect(payload.reviews).toEqual([]);
    expect(db.storyGroup.findMany).not.toHaveBeenCalled();expect(db.review.findMany).not.toHaveBeenCalled();expect(db.storeSettings.findFirst).not.toHaveBeenCalled();
  });
  it("loads social content without querying the product shelves again",async()=>{
    const response=await appleHome(new Request('https://test.invalid/api/app-store/home?phase=social'));
    expect(response.status).toBe(200);expect(db.product.groupBy).not.toHaveBeenCalled();expect(db.category.findMany).not.toHaveBeenCalled();
    expect(db.storyGroup.findMany).toHaveBeenCalledTimes(1);expect(db.review.findMany).toHaveBeenCalledTimes(1);
  });
  it('does not block the first products on categories, counts or social queries',async()=>{
    db.category.findMany.mockReturnValue(new Promise(()=>{}));db.product.groupBy.mockReturnValue(new Promise(()=>{}));
    db.storyGroup.findMany.mockReturnValue(new Promise(()=>{}));db.review.findMany.mockReturnValue(new Promise(()=>{}));
    const response=await appleHome(new Request('https://test.invalid/api/app-store/home?phase=initial'));
    expect(response.status).toBe(200);expect((await response.json()).data.catalogPhase).toBe('initial');
    expect(db.category.findMany).not.toHaveBeenCalled();expect(db.product.groupBy).not.toHaveBeenCalled();
    expect(db.storyGroup.findMany).not.toHaveBeenCalled();expect(db.review.findMany).not.toHaveBeenCalled();
  });
});
