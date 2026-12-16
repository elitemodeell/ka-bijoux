import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
const require = createRequire(import.meta.url);
const { checks, resolveProfile, configChecks } = require("../../mobile/scripts/testflight-security-preflight.cjs");
const { stagingOrigin, publicSupabaseKey, readEnvFile } = require("../../mobile/scripts/homologation-config.cjs");
const { assessBuilds } = require("../../mobile/scripts/check-apple-testflight.cjs");
const { checks: backendChecks } = require("../scripts/check-homologation.cjs");
const staging = { EXPO_PUBLIC_API_URL:"https://ka-staging.vercel.app", EXPO_PUBLIC_SITE_URL:"https://ka-staging.vercel.app", EXPO_PUBLIC_SUPABASE_URL:"https://stagingproject.supabase.co", EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY:"sb_publishable_synthetic_test_only_123456" };
const current={...staging,EXPO_PUBLIC_API_URL:"https://kabijoux.com.br",EXPO_PUBLIC_SITE_URL:"https://kabijoux.com.br",EXPO_PUBLIC_SUPABASE_URL:"https://sxohqngzypmxtmuulfoa.supabase.co",EXPO_PUBLIC_KA_ENVIRONMENT:"current-testflight"};
describe("TestFlight security preparation", () => {
  it("allows the requested internal TestFlight validation only with a real published workflow and protected catalogue", () => {
    const { assertDiditInternalTestReadiness } = require("../../mobile/scripts/build-ios-without-project-copy.cjs");
    const readiness = { at: new Date().toISOString(), application: "ce89e5bd-d8a8-4689-a14f-6270c24abfbf", environment: "live", readOnly: true, documentary18WorkflowConfirmed: true, enabled: true, secretMatchedBackend: true, version: "v3", url: "https://kabijoux.com.br/api/webhooks/age-verification", adultCatalogueEnabled: false, privateMediaReady: false };
    expect(() => assertDiditInternalTestReadiness(readiness)).not.toThrow();
    for (const patch of [{ environment: "sandbox" }, { documentary18WorkflowConfirmed: false }, { secretMatchedBackend: false }, { enabled: false }, { adultCatalogueEnabled: true }, { privateMediaReady: true }, { at: new Date(0).toISOString() }]) expect(() => assertDiditInternalTestReadiness({ ...readiness, ...patch })).toThrow("Didit internal TestFlight blocked");
  });
  it.each(["production", "testflight-homologation", undefined])("uses build 59 in the actual Expo CLI resolver despite inherited profile %s", (profile) => {
    const previous = { ...process.env };
    const appFile = new URL("../../mobile/app.json", import.meta.url);
    const before = readFileSync(appFile, "utf8");
    try {
      if (profile) process.env.EAS_BUILD_PROFILE = profile; else delete process.env.EAS_BUILD_PROFILE;
      process.env.KA_IOS_HOMOLOGATION_VERSION = "1.1.3";
      process.env.KA_IOS_HOMOLOGATION_BUILD_NUMBER = "49";
      const { configureBuildEnvironment } = require("../../mobile/scripts/build-ios-without-project-copy.cjs");
      expect(configureBuildEnvironment(current)).toEqual({ version: "1.1.4", buildNumber: "59", distribution: "APP_STORE", otaEnabled: false });
      expect(process.env.EAS_BUILD_PROFILE).toBe("testflight-adult-security");
      expect(readFileSync(appFile, "utf8")).toBe(before);
    } finally {
      for (const key of Object.keys(process.env)) if (!(key in previous)) delete process.env[key];
      Object.assign(process.env, previous);
    }
  });
  it("identifies missing staging credentials without contacting services", () => expect(checks({}).every((item: any) => !item.ok)).toBe(true));
  it("rejects production services in the staging preflight", () => {
    const results=checks({EXPO_PUBLIC_API_URL:"https://kabijoux.com.br",EXPO_PUBLIC_SITE_URL:"https://kabijoux.com.br",EXPO_PUBLIC_SUPABASE_URL:"https://sxohqngzypmxtmuulfoa.supabase.co"});
    expect(results.slice(0,3).every((item:any)=>!item.ok)).toBe(true);
  });
  it("reserves a store build profile with an independent update channel", () => {
    const eas=JSON.parse(readFileSync(new URL("../../mobile/eas.json", import.meta.url),"utf8"));
    expect(eas.build["testflight-adult-security"]).toMatchObject({extends:"testflight-homologation",environment:"production",channel:"testflight-adult-security",env:{EXPO_PUBLIC_APP_DISTRIBUTION:"APP_STORE",EXPO_PUBLIC_KA_ENVIRONMENT:"current-testflight"}});
  });
  it.each([
    "https://kabijoux.com.br./", "https://www.kabijoux.com.br", "https://x.kabijoux.com.br",
    "https://user:pass@ka-staging.vercel.app", "https://ka-staging.vercel.app/path",
    "https://ka-staging.vercel.app/?redirect=production", "http://ka-staging.vercel.app",
    "https://example.com", "https://stage.invalid", "https://127.0.0.1", "https://[::1]",
  ])("rejects unsafe staging origin %s", (url) => expect(stagingOrigin(url)).toBe(false));
  it("never certifies release gates with environment booleans", () => {
    const results=checks({...staging, APPLE_SIGNING_AND_ASC_ACCESS:"true", STAGING_APP_STORE_CATALOG_APPROVED:"true"});
    expect(results.slice(0,4).every((item:any)=>item.ok)).toBe(true);
    expect(results.filter((item:any)=>item.manual).every((item:any)=>!item.ok)).toBe(true);
  });
  it("rejects a service-role JWT or a public JWT from another Supabase project", () => {
    const jwt=(role:string,ref:string)=>`test.${Buffer.from(JSON.stringify({role,ref,exp:Math.floor(Date.now()/1000)+3600})).toString("base64url")}.test`;
    expect(publicSupabaseKey({EXPO_PUBLIC_SUPABASE_URL:staging.EXPO_PUBLIC_SUPABASE_URL,EXPO_PUBLIC_SUPABASE_ANON_KEY:jwt("service_role","stagingproject")})).toBe(false);
    expect(publicSupabaseKey({EXPO_PUBLIC_SUPABASE_URL:staging.EXPO_PUBLIC_SUPABASE_URL,EXPO_PUBLIC_SUPABASE_ANON_KEY:jwt("anon","production")})).toBe(false);
    expect(publicSupabaseKey({EXPO_PUBLIC_SUPABASE_URL:staging.EXPO_PUBLIC_SUPABASE_URL,EXPO_PUBLIC_SUPABASE_ANON_KEY:jwt("anon","stagingproject")})).toBe(true);
    expect(publicSupabaseKey({...staging,EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY:"sb_secret_should_never_be_bundled"})).toBe(false);
  });
  it("resolves inherited EAS values and Apple identity without touching services", () => {
    const eas=JSON.parse(readFileSync(new URL("../../mobile/eas.json",import.meta.url),"utf8"));
    const app=JSON.parse(readFileSync(new URL("../../mobile/app.json",import.meta.url),"utf8")).expo;
    const result=configChecks(eas,app,current);
    expect(result.results.every((item:any)=>item.ok)).toBe(true);
    expect(resolveProfile(eas).env.EXPO_PUBLIC_APP_DISTRIBUTION).toBe("APP_STORE");
    expect(resolveProfile(eas).environment).toBe("production");
    expect(()=>resolveProfile({build:{a:{extends:"b"},b:{extends:"a"}}},"a")).toThrow();
    const template=readEnvFile(new URL("../../mobile/.env.homologation.example",import.meta.url));
    expect(checks(template).slice(0,4).every((item:any)=>!item.ok)).toBe(true);
  });
  it("rejects stale/colliding build numbers even when a different build system uploaded them", () => {
    const included=[{type:"preReleaseVersions",id:"train",attributes:{version:"1.1.4"}}];
    const builds=[{attributes:{version:"65"},relationships:{preReleaseVersion:{data:{id:"train"}}}}];
    expect(assessBuilds(builds,included,"1.1.4","65")).toMatchObject({ok:false,collision:true});
    expect(assessBuilds(builds,included,"1.1.4","50").ok).toBe(false);
    expect(assessBuilds(builds,included,"1.1.4","66").ok).toBe(true);
  });
  it("resolves the real Expo config with OTA disabled and preserves production config", () => {
    const app=JSON.parse(readFileSync(new URL("../../mobile/app.json",import.meta.url),"utf8")).expo;
    const config=require("../../mobile/app.config.js");
    for(const [key,value] of Object.entries({...current,EAS_BUILD_PROFILE:"testflight-adult-security",EXPO_PUBLIC_APP_DISTRIBUTION:"APP_STORE",KA_IOS_HOMOLOGATION_VERSION:"1.1.4",KA_IOS_HOMOLOGATION_BUILD_NUMBER:"50"})) vi.stubEnv(key,value);
    const resolved=config({config:app});
    expect(resolved.updates.enabled).toBe(false);
    expect(resolved.updates.requestHeaders["expo-channel-name"]).toBe("testflight-adult-security");
    expect(resolved.extra.distribution).toBe("APP_STORE");
    expect(resolved.ios).toMatchObject({bundleIdentifier:app.ios.bundleIdentifier,buildNumber:"50",usesAppleSignIn:true,supportsTablet:true});
    vi.stubEnv("EXPO_PUBLIC_API_URL","https://unapproved-api.vercel.app");
    expect(()=>config({config:app})).toThrow("Current-project TestFlight configuration blocked");
    vi.stubEnv("EAS_BUILD_PROFILE","production"); vi.stubEnv("EXPO_PUBLIC_KA_ENVIRONMENT","production");
    expect(config({config:app})).toEqual(app);
  });
  it("fails the incomplete backend template and production DB/payment credentials", () => {
    const template=readEnvFile(new URL("../homologation.env.example",import.meta.url));
    expect(backendChecks(template).some((item:any)=>!item.ok)).toBe(true);
    const results=backendChecks({...template,SUPABASE_URL:staging.EXPO_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_URL:staging.EXPO_PUBLIC_SUPABASE_URL,DATABASE_URL:"postgresql://postgres.sxohqngzypmxtmuulfoa:synthetic@aws-0.pooler.supabase.com/postgres?sslmode=require",ASAAS_ENVIRONMENT:"production",ASAAS_API_KEY:"synthetic"});
    expect(results.find((item:any)=>item.key==="DATABASE_URL").ok).toBe(false);
    expect(results.find((item:any)=>item.key==="ASAAS_SANDBOX").ok).toBe(false);
  });
});
