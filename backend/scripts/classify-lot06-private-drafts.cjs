// Correct only newly imported private ERP drafts; never reclassify existing
// released products, alter commercial values or approve a distribution channel.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {context}=require('./adult-commercial-context.cjs');
async function main(){const {root,out,db}=context();try{
 const receipt=JSON.parse(fs.readFileSync(path.join(out,'lot06-sku-package-private-import-receipt.json'))),allowed=new Set(receipt.photos.filter(p=>p.newPrivateErpDraft).map(p=>p.productId));
 const categories=await db.category.findMany({orderBy:{id:'asc'}}),existing=categories.find(c=>c.id==='sub-preservativos'||c.slug==='sex-shop-preservativos');
 if(existing)assert(existing.parentId==='cat-sex-shop'&&existing.id==='sub-preservativos');
 const changes=[['3104000010204','sub-balas'],['3104000004834','sub-balas'],['3104000008199','cmr6c4ekq000nfu1prqi7mx2v'],['3104000004696','sub-masturbadores'],['3104000001508','sub-preservativos']];
 // The existing game category is identified from current official taxonomy.
 changes[2][1]=categories.find(c=>c.parentId==='cat-sex-shop'&&c.slug==='sex-shop-jogos').id;
 if(!process.argv.includes('--apply')){console.log(JSON.stringify({privateOnly:true,changes,newPrivateCategory:!existing}));return;}
 const report={at:new Date().toISOString(),project:'sxohqngzypmxtmuulfoa',privateOnly:true,newPrivateCategory:null,products:[],privateCategoryEnsured:'sub-preservativos',saleReleased:false};
 if(!existing){await db.category.create({data:{id:'sub-preservativos',name:'Preservativos',slug:'sex-shop-preservativos',parentId:'cat-sex-shop',active:false,order:11,distributionChannels:['ADMIN'],contentClassification:'ADULT_PRODUCT',policyReviewStatus:'REVIEW_REQUIRED',appStoreStatus:'PLAY_REVIEW_REQUIRED',playStoreStatus:'PLAY_BLOCKED'}});report.newPrivateCategory='sub-preservativos';}
 fs.writeFileSync(path.join(out,'lot06-sku-package-private-taxonomy.json'),JSON.stringify(report,null,2));
 for(const [sku,subcategoryId]of changes){
  assert.equal(await db.product.count({where:{sku}}),1);const before=await db.product.findFirstOrThrow({where:{sku},include:{images:true,variations:true}});assert(allowed.has(before.id)&&!before.active&&before.purchaseMode==='REVIEW');assert.deepEqual(before.distributionChannels,['ADMIN']);
  if(before.subcategoryId===subcategoryId)continue;
  const after=await db.$transaction(async tx=>{const after=await tx.product.update({where:{id:before.id},data:{subcategoryId},include:{images:true,variations:true}});await tx.adminAuditLog.create({data:{action:'KA_LOT06_PRIVATE_DRAFT_TAXONOMY',resource:'PRODUCT',resourceId:before.id,metadata:{sku,from:before.subcategoryId,to:subcategoryId,commercialDataChanged:false,approvalChanged:false}}});return after;});
  const omit=p=>{const {subcategoryId,updatedAt,...rest}=p;return JSON.stringify(rest);};assert.equal(omit(after),omit(before));report.products.push({id:before.id,sku,from:before.subcategoryId,to:subcategoryId});fs.writeFileSync(path.join(out,'lot06-sku-package-private-taxonomy.json'),JSON.stringify(report,null,2));
 }
 const afterCategories=await db.category.findMany({orderBy:{id:'asc'}});for(const category of categories)assert.deepEqual(afterCategories.find(c=>c.id===category.id),category);
 fs.writeFileSync(path.join(out,'lot06-sku-package-private-taxonomy.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await db.$disconnect()}}
main().catch(e=>{console.error(e.name+': '+e.message);process.exitCode=2});
