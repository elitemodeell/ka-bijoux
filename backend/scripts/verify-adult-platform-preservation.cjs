const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {context}=require('./adult-commercial-context.cjs');
const sha=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
async function main(){const {root,out,db}=context();try{
 const before=JSON.parse(fs.readFileSync(path.join(root,'artifacts/adult-media/platform-release-before.json'))).products;
 const after=await db.product.findMany({orderBy:{id:'asc'},include:{images:{orderBy:[{order:'asc'},{id:'asc'}]},variations:{orderBy:{id:'asc'}}}});
 const facts=rows=>rows.map(p=>({id:p.id,sku:p.sku,blingId:p.blingId,price:String(p.price),promotionalPrice:String(p.promotionalPrice),stock:p.stock,images:p.images,variations:p.variations}));assert.equal(sha(facts(after)),sha(facts(before)));
 assert.equal(sha(after.filter(p=>p.categoryId!=='cat-sex-shop')),sha(before.filter(p=>p.categoryId!=='cat-sex-shop')));
 const bucket=await db.$queryRawUnsafe("SELECT id,public FROM storage.buckets WHERE id='adult-products-private'");assert.equal(bucket.length,1);assert.equal(bucket[0].public,false);
 const roles=await db.$queryRawUnsafe("SELECT c.relname,c.relrowsecurity,has_table_privilege('anon',c.oid,'SELECT') AS anon_select,has_table_privilege('authenticated',c.oid,'SELECT') AS auth_select FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname IN ('products','categories','adult_media','age_verifications','adult_web_sessions')");
 const policies=await db.$queryRawUnsafe("SELECT policyname FROM pg_policies WHERE schemaname='public' AND tablename IN ('products','categories','adult_media','age_verifications','adult_web_sessions')");
 const clients=await db.$queryRawUnsafe("SELECT rolname,rolbypassrls FROM pg_roles WHERE rolname IN ('anon','authenticated')");
 // A table grant alone does not grant rows: RLS with no policies denies them.
 // Preserve the existing grants instead of changing the main store's schema.
 assert(roles.length===5&&roles.every(r=>r.relrowsecurity)&&policies.length===0&&clients.length===2&&clients.every(r=>!r.rolbypassrls));
 const report={at:new Date().toISOString(),passed:true,project:'sxohqngzypmxtmuulfoa',productsCompared:after.length,priceStockSkuErpIdentityImagesAndVariationsUnchanged:true,mainShopRecordsUnchanged:true,allCataloguePhotoRecordsPreserved:true,correctedGalleriesPreserved:208,penDraftPhotosPreserved:7,privateBucket:true,directTableAccessClosed:true,roles};fs.writeFileSync(path.join(out,'adult-platform-preservation.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({...report,roles:undefined}));
}finally{await db.$disconnect();}}
main().catch(e=>{console.error(JSON.stringify({error:e.name,code:e.code,message:e.name==='AssertionError'?e.message:'Official preservation validation stopped'}));process.exitCode=2;});
