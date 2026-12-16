import {beforeEach,describe,expect,it,vi} from "vitest";
const db=vi.hoisted(()=>({$queryRaw:vi.fn(),product:{count:vi.fn()},ageVerification:{count:vi.fn()},adultMedia:{count:vi.fn()}}));
const payment=vi.hoisted(()=>({loadPaymentConfig:vi.fn(),loadAsaasFeatureConfig:vi.fn()}));
vi.mock("@/lib/prisma",()=>({prisma:db}));
vi.mock("@/lib/payments/config",()=>payment);
import {GET} from "@/app/api/app-store/readiness/route";
beforeEach(()=>{
  vi.stubEnv("SUPABASE_URL","https://sxohqngzypmxtmuulfoa.supabase.co");
  vi.stubEnv("SUPABASE_AUTH_TRANSITION_ENABLED","true");
  vi.stubEnv("SUPABASE_ANON_KEY","synthetic-public-key");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY","synthetic-private-key-never-returned");
  vi.stubEnv("ADULT_CATALOG_ENABLED","false");vi.stubEnv("ADULT_MEDIA_PRIVATE_READY","false");
  db.$queryRaw.mockReset().mockResolvedValue([{tables:BigInt(4),unsafe:BigInt(0)}]);
  db.product.count.mockReset().mockImplementation(async({where}:any)=>JSON.stringify(where).includes('SEXUALLY_EXPLICIT')?0:1);
  db.ageVerification.count.mockReset().mockResolvedValue(0);db.adultMedia.count.mockReset().mockResolvedValue(0);
  payment.loadPaymentConfig.mockReset().mockReturnValue({});payment.loadAsaasFeatureConfig.mockReset().mockReturnValue({});
  vi.stubGlobal("fetch",vi.fn(()=>{throw new Error("Readiness must not contact a payment or identity provider");}));
});
describe("existing backend TestFlight release contract",()=>{
  it("requires an independently reviewed Apple catalogue and returns only non-cached booleans",async()=>{
    const response=await GET();expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await response.json()).toMatchObject({ready:true,distribution:"APP_STORE",adultEnabled:false});
    const filter=JSON.stringify(db.product.count.mock.calls[0]);
    expect(filter).toContain("APP_STORE");expect(filter).toContain("appStoreStatus");expect(filter).toContain("APPROVED");
    expect(fetch).not.toHaveBeenCalled();
  });
  it("blocks missing migrations, without returning database errors or keys",async()=>{
    db.ageVerification.count.mockRejectedValue(new Error("synthetic-private-key-never-returned"));
    const response=await GET();expect(response.status).toBe(503);const body=await response.text();
    expect(body).not.toContain("synthetic-private-key");expect(JSON.parse(body).checks.schema).toBe(false);
  });
  it.each([{tables:BigInt(3),unsafe:BigInt(0)},{tables:BigInt(4),unsafe:BigInt(1)}])("blocks incomplete tables or grants that bypass backend authorization ($tables / $unsafe)",async security=>{
    db.$queryRaw.mockResolvedValue([security]);expect((await GET()).status).toBe(503);
  });
  it("keeps a migrated but unreviewed empty catalogue blocked",async()=>{
    db.product.count.mockResolvedValue(0);const response=await GET();expect(response.status).toBe(503);
    expect((await response.json()).checks.catalogue).toBe(false);
  });
  it("blocks a direct catalogue-table policy that could bypass backend distribution checks",async()=>{
    db.$queryRaw.mockReset().mockResolvedValueOnce([{tables:BigInt(4),unsafe:BigInt(0)}]).mockResolvedValueOnce([{tables:BigInt(4),unsafe:BigInt(1)}]);
    const response=await GET();expect(response.status).toBe(503);
    expect((await response.json()).checks).toMatchObject({schema:true,directDatabaseClosed:false});
  });
  it("blocks an enabled adult flag even if media are not ready",async()=>{
    vi.stubEnv("ADULT_CATALOG_ENABLED","true");const response=await GET();expect(response.status).toBe(503);
    expect((await response.json()).checks.webReleaseConsistent).toBe(false);
  });
  it("blocks missing auth and invalid checkout configuration without starting a payment",async()=>{
    vi.stubEnv("SUPABASE_AUTH_TRANSITION_ENABLED","false");payment.loadPaymentConfig.mockImplementation(()=>{throw new Error("missing");});
    const response=await GET();expect(response.status).toBe(503);
    expect((await response.json()).checks).toMatchObject({authentication:false,checkoutConfiguration:false});expect(fetch).not.toHaveBeenCalled();
  });
});
