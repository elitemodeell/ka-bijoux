import { stockProofs } from './adult-commercial';
import { privateAdultMedia } from './adult-media';

// Call only after the route's fresh age/channel authorization and current DB
// product filter. Checkout still confirms live Bling before creating payment.
export async function adultDatabaseSales<T extends {id:string;sku?:string|null;blingId?:string|null;price:unknown;stock:unknown;purchaseReviewRequired?:boolean;images:Array<{url:string}>;variations?:unknown[]}>(products:T[]) {
  const [proofs, reviewed] = await Promise.all([stockProofs(products.map(p=>p.id)),privateAdultMedia(products)]);
  return reviewed.flatMap(p=>{
    const proof=proofs.get(p.id);
    if(!proof || proof.source!=='official-backend-Bling' || !proof.active || proof.format!=='S' || proof.sku!==p.sku || proof.blingId!==p.blingId || proof.price!==Number(p.price) || proof.stock<=0 || p.purchaseReviewRequired || p.variations?.length || Number(p.stock)<=0 || !p.images.length) return [];
    return [{...p,stock:Math.min(Number(p.stock),proof.stock),image:p.images[0].url}];
  });
}
