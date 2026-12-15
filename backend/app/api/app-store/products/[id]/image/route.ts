import sharp from "sharp";
import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { isGooglePlayEligibleRecord } from "@/lib/google-play-distribution";
import { appStoreHandler } from "@/lib/distribution-context";
import { freshCatalogResponse } from "@/lib/fresh-catalog-cache";
import { isRestrictedProduct } from "@/lib/adult-policy";
import { isOfficialCatalogPhoto } from "@/lib/catalog-photo";
export const dynamic = "force-dynamic";
export const preferredRegion = "gru1";
const site = "https://kabijoux.com.br", storage = "https://sxohqngzypmxtmuulfoa.supabase.co";
function canonical(value: string) {
  try { const url=new URL(value,site); url.searchParams.delete("v"); return url.href; } catch { return null; }
}
type ImageProduct=Prisma.ProductGetPayload<{include:{category:true;subcategory:true;images:true;variations:true}}>;
export const GET = appStoreHandler(async (req: NextRequest, props: { params: Promise<{id:string}> }) => {
  const {id}=await props.params, width=Number(req.nextUrl.searchParams.get("w")??512), requested=canonical(req.nextUrl.searchParams.get("photo")??"");
  if(![256,512,768].includes(width)||!requested)return new Response(null,{status:400});
  // A URL, client header or old cache entry is never authorization. The product
  // and its owning category/subcategory must still pass the central Apple policy.
  // One parameterized read supplies the full CURRENT record to the existing
  // central policy evaluator. No duplicated SQL authorization rules, relation
  // round trips, whole-catalogue scan, or TTL-based approval cache per image.
  let product:ImageProduct|undefined;
  try {
    const rows=await prisma.$queryRaw<{product:ImageProduct}[]>(Prisma.sql`SELECT to_jsonb(p) || jsonb_build_object(
      'category',to_jsonb(c),'subcategory',to_jsonb(s),
      'images',COALESCE((SELECT jsonb_agg(to_jsonb(i) ORDER BY i."order",i.id) FROM product_images i WHERE i."productId"=p.id),'[]'::jsonb),
      'variations',COALESCE((SELECT jsonb_agg(to_jsonb(v) ORDER BY v."order",v.id) FROM product_variations v WHERE v."productId"=p.id AND v.active),'[]'::jsonb)
      ) AS product FROM products p JOIN categories c ON c.id=p."categoryId" LEFT JOIN categories s ON s.id=p."subcategoryId" WHERE p.id=${id}`);
    product=rows[0]?.product;
  } catch {return new Response(null,{status:503});}
  if(!product||!isGooglePlayEligibleRecord(product)||isRestrictedProduct(product))return new Response(null,{status:404});
  const owned=[...product.images.filter(i=>isOfficialCatalogPhoto(i.url,product.id,product.sku)).map(i=>i.url),
    ...product.variations.filter(v=>v.imageUrl&&isOfficialCatalogPhoto(v.imageUrl,product.id,v.sku,v.id)).map(v=>v.imageUrl!)];
  const source=owned.find(value=>canonical(value)===requested);
  if(!source)return new Response(null,{status:404});
  const url=new URL(source,site);
  if(url.username||url.password||url.protocol!=="https:"||!((url.origin===storage&&url.pathname.startsWith('/storage/v1/object/public/products/'))||
    (url.origin===site&&/^\/(uploads\/products|imagens)\//.test(url.pathname))))return new Response(null,{status:404});
  const currentRevision=createHash('sha256').update(JSON.stringify(product)).digest('hex');
  return freshCatalogResponse(req,async()=>{try {
    const response=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(8000),cache:"no-store"});
    if(!response.ok||!/^image\/(jpeg|png|webp)/.test(response.headers.get("content-type")??"")||Number(response.headers.get("content-length")??0)>5*1024*1024){await response.body?.cancel();return new Response(null,{status:502});}
    const reader=response.body?.getReader();if(!reader)return new Response(null,{status:502});
    const chunks:Uint8Array[]=[];let bytes=0;
    try {while(true){const item=await reader.read();if(item.done)break;bytes+=item.value.length;if(bytes>5*1024*1024)throw Error('Image limit');chunks.push(item.value);}} finally {await reader.cancel().catch(()=>undefined);}
    const body=await sharp(Buffer.concat(chunks),{limitInputPixels:16_000_000,pages:1}).rotate().resize({width,withoutEnlargement:true}).webp({quality:80}).toBuffer();
    return new Response(new Uint8Array(body),{headers:{"Content-Type":"image/webp","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
  }catch{return new Response(null,{status:502});}},async()=>currentRevision);
});
