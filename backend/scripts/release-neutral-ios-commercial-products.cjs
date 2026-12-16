const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {context}=require('./adult-commercial-context.cjs'),{readCurrentVercel,PROJECT}=require('./current-vercel-readonly.cjs');
async function main(){const {root,out,db}=context();try{
 const plan=JSON.parse(fs.readFileSync(path.join(out,'commercial-286-publication-plan.json'))),chosen=plan.rows.filter(p=>p.iosEligible);assert.equal(chosen.length,8);
 const publication=JSON.parse(fs.readFileSync(path.join(out,'storefront-production-promotion.json'))),remote=await readCurrentVercel();
 assert(publication.webCommercial&&publication.currentAgeAndPrivateMediaPreserved&&publication.published);assert.equal(publication.project,PROJECT);assert.equal(remote.alias.deploymentId,publication.deployment);
 const reportFile=path.join(out,'commercial-286-ios-release.json');if(fs.existsSync(reportFile)){const old=JSON.parse(fs.readFileSync(reportFile));assert(old.completed&&old.count===8);console.log(JSON.stringify({alreadyApplied:true,count:8}));return;}
 const products=await db.product.findMany({where:{id:{in:chosen.map(p=>p.id)}},include:{images:{orderBy:[{order:'asc'},{id:'asc'}]},variations:true}});assert.equal(products.length,8);
 const note='Avaliação interna de compatibilidade KA Bijoux: embalagens neutras de higiene pessoal e aromatizantes bucais, sem nudez, representações anatômicas, atividade sexual explícita ou promessas clínicas. Fontes originais e galerias oficiais preservadas e verificadas. Mesma comprovação Didit vigente e seleção individual APP_STORE. Não é alegação de aprovação individual pela Apple; não inclui acessórios/estimulantes nem altera o Android.';
 const results=await db.$transaction(async tx=>{
  for(const p of products){assert(p.active&&p.publicationStatus==='PUBLISHED'&&p.policyReviewStatus==='APPROVED'&&p.distributionChannels.includes('WEB_FULL')&&p.stock>0&&p.variations.length===0);
   const approvals=await tx.$queryRaw`SELECT product_id FROM ka_catalog_private.photo_publication_approvals WHERE product_id=${p.id} AND sku=${p.sku} AND bling_id=${p.blingId} AND revoked_at IS NULL AND cardinality(approved_image_urls)>0`;assert.equal(approvals.length,1);
   await tx.product.update({where:{id:p.id},data:{appStoreStatus:'PLAY_ALLOWED',distributionChannels:[...new Set([...p.distributionChannels,'APP_STORE'])],policyReviewNotes:note,policyReviewedAt:new Date(),policyReviewedBy:'KA user-delegated compatibility review'}});
   await tx.adminAuditLog.create({data:{action:'APP_STORE_COMPATIBILITY_RELEASE',resource:'PRODUCT',resourceId:p.id,metadata:{notes:note,previousChannels:p.distributionChannels,preservedImages:p.images.map(i=>i.url),source:'commercial-286-publication-plan.json',appleIndividualApprovalClaimed:false,ageProofPreserved:true}}});
  }
  for(const id of new Set(products.flatMap(p=>[p.categoryId,p.subcategoryId]).filter(Boolean))){const c=await tx.category.findUniqueOrThrow({where:{id}});await tx.category.update({where:{id},data:{appStoreStatus:'PLAY_ALLOWED',policyReviewStatus:'APPROVED',contentClassification:'ADULT_PRODUCT',distributionChannels:[...new Set([...c.distributionChannels,'APP_STORE'])],policyReviewNotes:note,policyReviewedAt:new Date(),policyReviewedBy:'KA user-delegated compatibility review'}});}
  return products.map(p=>({id:p.id,sku:p.sku,name:p.name,previousIos:p.distributionChannels.includes('APP_STORE'),price:Number(p.price),stock:p.stock}));
 },{isolationLevel:'Serializable',timeout:30000});
 const after=await db.product.findMany({where:{id:{in:chosen.map(p=>p.id)}},include:{images:{orderBy:[{order:'asc'},{id:'asc'}]},variations:true}});
 for(const p of products){const a=after.find(a=>a.id===p.id);assert.equal(JSON.stringify(a.images),JSON.stringify(p.images));assert.equal(JSON.stringify(a.variations),JSON.stringify(p.variations));assert.equal(String(a.price),String(p.price));assert.equal(a.stock,p.stock);assert(a.distributionChannels.includes('APP_STORE'));}
 const report={at:new Date().toISOString(),completed:true,count:8,added:results.filter(p=>!p.previousIos).length,products:results,compatibleWith:'1.1.4 (59)',backendDeployment:publication.deployment,priceStockAndImagesPreserved:true,androidChanged:false,newNativeBuildRequired:false,appleIndividualApprovalClaimed:false};fs.writeFileSync(reportFile,JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await db.$disconnect();}}
main().catch(e=>{console.error(JSON.stringify({error:e.name,code:e.code,message:e.name==='AssertionError'?e.message:'Official native selection release stopped'}));process.exitCode=2;});
