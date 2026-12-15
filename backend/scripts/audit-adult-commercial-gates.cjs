const fs=require('node:fs'),path=require('node:path');
const {context}=require('./adult-commercial-context.cjs');
async function main(){const {out,db}=context();try{
 const prior=JSON.parse(fs.readFileSync(path.join(out,'active-adult-products-individual.json'))),ids=prior.products.map(p=>p.id);
 const products=await db.product.findMany({where:{id:{in:ids}},select:{id:true,sku:true,blingId:true,stock:true,active:true,publicationStatus:true,distributionChannels:true,purchaseMode:true,policyReviewStatus:true,price:true,images:{select:{url:true}}}});
 const approvals=await db.$queryRawUnsafe('SELECT product_id, bling_id, sku, revoked_at, approved_image_urls FROM ka_catalog_private.photo_publication_approvals WHERE product_id=ANY($1::text[])',ids);
 const holds=await db.$queryRawUnsafe('SELECT product_id,sku,reason FROM ka_catalog_private.commercial_holds WHERE released_at IS NULL AND (product_id=ANY($1::text[]) OR sku=ANY($2::text[]))',ids,products.map(p=>p.sku));
 const rows=products.map(p=>({...p,price:Number(p.price),images:undefined,photoApprovalValid:approvals.some(a=>a.product_id===p.id&&!a.revoked_at&&a.bling_id===p.blingId&&a.sku===p.sku&&p.images.length&&p.images.every(i=>a.approved_image_urls.includes(i.url))),commercialHold:holds.filter(h=>h.product_id===p.id||h.sku===p.sku).map(h=>h.reason)}));
 const report={at:new Date().toISOString(),project:'sxohqngzypmxtmuulfoa',readOnly:true,cause:'ka_catalog_original_photo_gate: linking a previously absent Bling ID requires original-photo provenance approval. No trigger or hold was disabled.',products:rows};
 fs.writeFileSync(path.join(out,'adult-commercial-publication-gates.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify({products:rows.length,active:rows.filter(p=>p.active).length,originalPhotoApproved:rows.filter(p=>p.photoApprovalValid).length,held:rows.filter(p=>p.commercialHold.length).length,cause:report.cause}));
 }finally{await db.$disconnect()}}
main().catch(e=>{console.error(e.message);process.exitCode=2});
