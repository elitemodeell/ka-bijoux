import inventory from "../../shared/current-restricted-media-probes.json";

const restrictedPaths = new Set(inventory.sources.map(source => decodeURIComponent(source.path)));
const storefront = "https://kabijoux.com.br";
const storage = "https://sxohqngzypmxtmuulfoa.supabase.co";
export function isPrivateNativePhoto(source:string|null|undefined):boolean {
  try {const url=new URL(source??'',storefront);return url.origin===storefront&&/^\/api\/(?:app-store|mobile)\/adult-media\//.test(url.pathname);}catch{return false;}
}

// Presentation defence only. Server authorization and private Storage remain
// mandatory. In particular, never let a cached old URL reach expo-image.
export function safeNativeProductMedia(source: string | null | undefined): boolean {
  if (!source || source !== source.trim() || source.includes("\\") || source.startsWith("//")) return false;
  try {
    const url = new URL(source, storefront);
    if (url.protocol !== "https:" || url.username || url.password || ![storefront, storage].includes(url.origin)) return false;
    let pathname = url.pathname;
    for (let i = 0; i < 4; i++) {
      const decoded = decodeURIComponent(pathname);
      if (decoded === pathname) break;
      pathname = decoded;
    }
    if (pathname.includes('//') || pathname.includes('\\') || /%[a-f0-9]{2}/i.test(pathname)) return false;
    if (pathname.startsWith("/api/adult/") || pathname === "/_next/image") return false;
    const canonical = pathname.replace(/^\/storage\/v1\/(?:object|render\/image)\/(?:public|authenticated|sign)\//, "/storage/v1/object/public/");
    if (canonical.startsWith('/storage/v1/object/public/adult-products-private/')) return false;
    return !restrictedPaths.has(canonical);
  } catch { return false; }
}

// The server accepts only a CURRENTLY approved product's own gallery/variation
// photo, not an arbitrary remote URL. It rechecks policy before cached bytes.
export function reviewedProductThumbnail(productId:string,source:string|null,width:number):string|null {
  if(!source||!safeNativeProductMedia(source)||!/^[A-Za-z0-9_-]+$/.test(productId))return null;
  const size=width<=256?256:width<=512?512:768;
  const privatePath = new URL(source, storefront).pathname;
  if (isPrivateNativePhoto(source)) {
    const mediaId = privatePath.slice(privatePath.lastIndexOf('/')+1);
    if (!mediaId.startsWith(`${productId}~`)) return null;
    return `${storefront}${privatePath}?w=${size}`;
  }
  return `${storefront}/api/app-store/products/${encodeURIComponent(productId)}/image?w=${size}&photo=${encodeURIComponent(source)}`;
}
