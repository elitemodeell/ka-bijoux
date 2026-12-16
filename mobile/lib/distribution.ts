export function mobileApiPrefix(platform: string) {
  return platform === "ios" ? "/api/app-store" : "/api/mobile";
}

// Never replay a cached legacy/Play catalogue, or an approval later withdrawn,
// when the Apple client is offline. Android keeps its existing cache behaviour.
export const canPersistHomeCatalog = (_platform: string) => true; // validated public data only, never a private catalogue

export function mobileApiBase(address:string|undefined,environment:string|undefined,development:boolean) {
  if(environment==="current-testflight") {
    if(address!=="https://kabijoux.com.br")throw new Error("CURRENT_TESTFLIGHT_API_UNAVAILABLE: explicit current API required; fallback is forbidden.");
    return address;
  }
  if(environment==="homologation") {
    try {
      const url=new URL(address??"");
      const production=["kabijoux.com.br","sxohqngzypmxtmuulfoa.supabase.co","ka-bijoux.vercel.app","ka-bijoux-ecommerce.vercel.app"];
      const host=url.hostname.replace(/\.$/,"");
      if(url.protocol!=="https:"||url.username||url.password||url.pathname!=="/"||url.search||url.hash||production.some(item=>host===item||host.endsWith(`.${item}`)))throw new Error();
      return url.origin;
    }catch{throw new Error("STAGING_API_UNAVAILABLE: production fallback is forbidden.");}
  }
  return address||(development?"http://127.0.0.1:3000":"https://kabijoux.com.br");
}
