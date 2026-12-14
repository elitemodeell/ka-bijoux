import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { adultWebProductWhere } from "../lib/adult-storefront";
import { adultReleaseEnabled } from "../lib/adult-policy";

function load(relative: string, dependencies: Record<string, unknown>) {
  const module={exports:{} as any};
  const jsx=(type:any,props:any)=>({type,props});
  runInNewContext(ts.transpileModule(readFileSync(resolve(__dirname,"..",relative),"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,{module,exports:module.exports,require:(name:string)=>name==="react/jsx-runtime"?{jsx,jsxs:jsx,Fragment:"Fragment"}:dependencies[name]??(()=>{throw Error(name)})()});
  return module.exports;
}
const requireProof=vi.fn(),listing=vi.fn(),unavailable=vi.fn();
function page(subcategory=false){return load(subcategory?"app/(loja)/categoria/sex-shop/[subcategoria]/page.tsx":"app/(loja)/categoria/sex-shop/page.tsx",{
  "@/lib/adult-page-access":{requireVerifiedAdultPage:requireProof},"@/lib/adult-policy":{adultReleaseEnabled},
  "@/components/loja/AdultStorefrontUnavailable":unavailable,"@/components/loja/ProductListingPage":listing,"next/link":"Link","next/navigation":{notFound:()=>{throw Error("NOT_FOUND")}},"@/lib/catalog":{getSubcategoryByPath:(_:string,s:string)=>s==="lubrificantes"?{name:"Lubrificantes",description:"Catálogo existente",slug:"sex-shop-lubrificantes",pathSlug:s}:null},
});}
beforeEach(()=>{requireProof.mockResolvedValue(undefined);vi.stubEnv("ADULT_CATALOG_ENABLED","");vi.stubEnv("ADULT_MEDIA_PRIVATE_READY","");});
describe("verified age is independent from commercial catalogue release",()=>{
  it("requires real proof before rendering even the neutral storefront",async()=>{requireProof.mockRejectedValueOnce(Error("AGE_REQUIRED"));await expect(page().default({})).rejects.toThrow("AGE_REQUIRED");expect(listing).not.toHaveBeenCalled();});
  it.each([["",""],["true",""],["","true"]])("never exposes catalogue data with incomplete release flags %j",async(a,b)=>{vi.stubEnv("ADULT_CATALOG_ENABLED",a);vi.stubEnv("ADULT_MEDIA_PRIVATE_READY",b);const result=await page().default({});expect(requireProof).toHaveBeenCalled();expect(result.type).toBe(unavailable);expect(listing).not.toHaveBeenCalled();expect(JSON.stringify(result)).not.toMatch(/storage\/v1|uploads\/products/);});
  it("recognizes proof inside a subcategory without looping through confirmation",async()=>{const result=await page(true).default({params:Promise.resolve({subcategoria:"lubrificantes"})});expect(result.type).toBe(unavailable);expect(result.props.categoryName).toBe("Lubrificantes");});
  it("does not invent categories from route parameters",async()=>{await expect(page(true).default({params:Promise.resolve({subcategoria:"unknown"})})).rejects.toThrow("NOT_FOUND");});
  it("retains the shared catalogue when all existing release conditions are satisfied",async()=>{vi.stubEnv("ADULT_CATALOG_ENABLED","true");vi.stubEnv("ADULT_MEDIA_PRIVATE_READY","true");const result=await page().default({searchParams:Promise.resolve({q:"SKU",sort:"price_asc"})});expect(result.props.children[1].type).toBe(listing);expect(result.props.children[1].props).toMatchObject({title:"Sex Shop +18",categorySlug:"sex-shop",searchParams:{q:"SKU",sort:"price_asc"}});});
  it("requires product and category review rather than treating an active row as approved",()=>{const w=adultWebProductWhere();expect(w).toMatchObject({active:true,publicationStatus:"PUBLISHED",policyReviewStatus:"APPROVED",distributionChannels:{has:"WEB_FULL"},price:{gt:0},category:{is:{active:true,policyReviewStatus:"APPROVED",distributionChannels:{has:"WEB_FULL"}}}});expect(w.OR).toHaveLength(2);});
});

describe("real web age-gate navigation",()=>{
  function harness(state:string,allowed=false){
    const effects:(()=>any)[]=[],replace=vi.fn(),onAuthStateChange=vi.fn(()=>({data:{subscription:{unsubscribe:vi.fn()}}}));
    const fetcher=vi.fn(async(url:string)=>({ok:true,json:async()=>({data:{authenticated:true,state,allowed,available:true}})}));
    // Inject browser boundaries into this separate VM evaluation.
    const module={exports:{} as any},jsx=(type:any,props:any)=>({type,props});const env:any={...{fetch:fetcher,window:{location:{replace},addEventListener:vi.fn(),removeEventListener:vi.fn()},document:{visibilityState:"visible",addEventListener:vi.fn(),removeEventListener:vi.fn()},setTimeout,clearTimeout}};
    const dependencies:any={react:{useState:(v:any)=>[v,vi.fn()],useRef:(v:any)=>({current:v}),useEffect:(fn:()=>any)=>effects.push(fn)},"react/jsx-runtime":{jsx,jsxs:jsx},"next/link":"Link","@/lib/supabase-browser":{getSupabaseBrowserClient:()=>({auth:{getSession:async()=>({data:{session:{access_token:"synthetic"}}}),onAuthStateChange}})}};
    runInNewContext(ts.transpileModule(readFileSync(resolve(__dirname,"../components/loja/AdultAccessGate.tsx"),"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,{module,exports:module.exports,require:(n:string)=>dependencies[n],...env});
    module.exports.default();return{effects,replace,fetcher};
  }
  it("goes directly to the storefront for valid proof even when commercial release is closed",async()=>{const h=harness("VERIFIED",false);const cleanup=h.effects[0]();await new Promise(resolve=>setImmediate(resolve));expect(h.fetcher).toHaveBeenCalledTimes(2);expect(h.replace).toHaveBeenCalledExactlyOnceWith("/categoria/sex-shop");cleanup();});
  it.each(["PENDING","UNDERAGE","REVOKED","EXPIRED","UNVERIFIED"])("does not redirect an unapproved %s response even with an inconsistent allowed flag",async state=>{const h=harness(state,true);const cleanup=h.effects[0]();await new Promise(resolve=>setImmediate(resolve));expect(h.replace).not.toHaveBeenCalled();cleanup();});
});
