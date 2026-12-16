import {Prisma} from '@prisma/client';
import {prisma} from './prisma';
import {readAdultBlingStock} from './adult-bling-stock';
import {stockProofs} from './adult-commercial';

// Existing OAuth and catalogue only. Synchronization never approves a product,
// changes a gallery/channel, restores a withdrawn item or writes to Bling.
export async function syncApprovedAdultCommerce() {
 const products=await prisma.product.findMany({where:{category:{is:{slug:'sex-shop'}},publicationStatus:'PUBLISHED',policyReviewStatus:'APPROVED',
   distributionChannels:{has:'WEB_FULL'},sku:{not:null},blingId:{not:null},variations:{none:{}}},
   select:{id:true,sku:true,blingId:true,stock:true,price:true,active:true,updatedAt:true}});
 let updated=0,failed=0;
 const previousProofs=await stockProofs(products.map(p=>p.id));
 for(let start=0;start<products.length;start+=20){
  const batch=products.slice(start,start+20);
  const reconcile=async(chosen:typeof batch)=>{
   const proofs=await readAdultBlingStock(chosen);
   const payload=chosen.map(p=>{const proof=proofs.find(a=>a.sku===p.sku&&a.blingId===p.blingId);if(!proof)throw Error('Identity not confirmed');const previous=previousProofs.get(p.id);const valid=previous?.source==='official-backend-Bling'&&previous.sku===p.sku&&previous.blingId===p.blingId&&Number.isSafeInteger(previous.stock);return{id:p.id,sku:p.sku,blingId:p.blingId,price:proof.price,stock:proof.stock,previousErpStock:valid?previous.stock:null,active:p.active&&proof.active,updatedAt:p.updatedAt.toISOString()};});
   await prisma.$transaction(async tx=>{
    const changed=await tx.$executeRaw(Prisma.sql`
      WITH input AS (SELECT * FROM jsonb_to_recordset(${JSON.stringify(payload)}::jsonb)
       AS x(id text,sku text,"blingId" text,price numeric,stock int,"previousErpStock" int,active boolean,"updatedAt" timestamptz))
      UPDATE public.products p SET price=x.price,
       stock=CASE WHEN x."previousErpStock" IS NOT NULL THEN LEAST(x.stock,p.stock+x.stock-x."previousErpStock")
        WHEN EXISTS(SELECT 1 FROM public.order_items o WHERE o."productId"=p.id) THEN LEAST(p.stock,x.stock) ELSE x.stock END,
       active=x.active,"importedAt"=now(),"updatedAt"=date_trunc('milliseconds',now())
      FROM input x WHERE p.id=x.id AND p.sku=x.sku AND p."blingId"=x."blingId" AND p."updatedAt"=x."updatedAt"
       AND p."policyReviewStatus"='APPROVED' AND p."publicationStatus"='PUBLISHED' AND 'WEB_FULL'=ANY(p."distributionChannels")
    `);
    if(changed!==chosen.length)throw Error('Concurrent catalogue change; batch not applied');
    await tx.adminAuditLog.createMany({data:chosen.map(p=>({action:'ADULT_BLING_RECONCILED',resource:'PRODUCT',resourceId:p.id,
      metadata:{operator:'Existing KA OAuth scheduled commercial synchronization',proof:proofs.find(a=>a.sku===p.sku)!,before:{price:String(p.price),stock:p.stock},approvalsChanged:false,photosChanged:false,localOrderInventoryPreserved:true}}))});
   },{isolationLevel:'Serializable',timeout:30000});
   updated+=chosen.length;
  };
  try{await reconcile(batch);}catch{
   // A missing SKU/provider response never stops the other eligible products.
   for(const p of batch){try{await reconcile([p]);}catch{failed++;}await new Promise(r=>setTimeout(r,400));}
  }
  await new Promise(r=>setTimeout(r,400));
 }
 return {scoped:products.length,updated,failed,approvalsChanged:false,photosChanged:false,erpWrites:false};
}
