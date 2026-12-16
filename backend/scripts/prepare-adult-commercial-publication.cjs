// Reuse completed official photographic evidence, current ERP and the existing
// catalogue. No generated assets, ERP writes, catalogue copies or sale writes.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {context}=require('./adult-commercial-context.cjs'),{protect}=require('./lib/private-local-file.cjs');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const REGULATORY={
 '4711':'PARACETADURO','4713':'VAMOS SER FELIZ','4706':'ANIS SEX','4715':'METE FICHA',
 '4708':'JANUMETE','4723':'DANDO UMA ERÓTICO GENÉRICO','4710':'PIROCAEXANA','4722':'COMEANEL',
 '4717':'MAIS BUMBUM','4707':'BEIJO GREGO','4712':'FOFA TOBA','4703':'KAMA SUTRA','4705':'METIOULATE',
 '4714':'PERERECARD','4704':'RIVOSEX','1491':'NABUCETIM','8089':'PIROCAEXANA','1500':'NOCUCEDIM',
 '4716':'NABUCETÃO','3960':'NAPEPEXSEGRED LOVE','4788':'SEMPRE VIRGEM MAGIC GEL'
};
// Platform eligibility comes from documented per-product assessments, never a SKU quota.
const suffix=sku=>String(sku??'').slice(6).replace(/^0+/,'');
async function main(){const c=context(),{root,out,env,db}=c,dir=path.join(root,'artifacts/adult-media');try{
 const load=n=>JSON.parse(fs.readFileSync(path.join(out,n))),before=JSON.parse(fs.readFileSync(path.join(dir,'commercial-286-before.json'))),erp=JSON.parse(fs.readFileSync(path.join(dir,'commercial-286-live-bling.json')));
 assert(erp.complete&&erp.records.length===286);assert(Date.now()-Date.parse(erp.completedAt)<24*3600000);
 const evidence=new Map();
 for(const [receipt,manifest]of [['adult-image-private-staging-receipt.json','adult-image-correction-manifest.json'],['adult-nongenerative-private-staging-receipt.json','adult-nongenerative-manifest.json']]){
  const m=load(manifest);for(const p of load(receipt).products){const a=m.products.find(x=>x.sku===p.sku);assert(a?.visualQA==='NO_VISIBLE_DIVERGENCE_OBSERVED'&&a.sha256===p.sha256&&p.privateReadbackVerified);assert.equal(sha(fs.readFileSync(path.join(root,a.path))),p.sha256);const entry={...p,originalSha:a.originalSha256,evidence:manifest,method:m.mode??a.recipe?.method};evidence.set(p.productId,[...(evidence.get(p.productId)||[]),entry]);}
 }
 for(const f of ['lot06-private-import-receipt.json','lot06-sku-package-private-import-receipt.json'])for(const p of load(f).photos){assert(p.applied&&p.originalSourceSha256);evidence.set(p.productId,[...(evidence.get(p.productId)||[]),{...p,originalSha:p.originalSourceSha256,evidence:f,method:'PREVIOUS_EXACT_SKU_PHOTOGRAPHIC_COMPARISON'}]);}
 const pen=load('adult-pen-private-gallery-receipt.json');assert.equal(new Set([...evidence.keys(),pen.productId]).size,208);
 const held=await db.$queryRawUnsafe('SELECT * FROM ka_catalog_private.commercial_holds WHERE released_at IS NULL');
 const approvals=await db.$queryRawUnsafe('SELECT product_id,approved_image_urls FROM ka_catalog_private.photo_publication_approvals WHERE revoked_at IS NULL');
 const media=await db.adultMedia.findMany({where:{bucket:'adult-products-private',sourceRetiredAt:{not:null}},select:{id:true,productId:true,objectPath:true,sourceHash:true}});
 const reviewFile=path.join(out,'adult-platform-decisions.json');
 const platformReviews=new Map((fs.existsSync(reviewFile)?load('adult-platform-decisions.json').products:[]).map(p=>[p.id,p]));
 const rows=[];
 for(const p of before.products){const r=erp.records.find(r=>r.id===p.id),d=r.bling,reasons=[...r.errors],gallery=(evidence.get(p.id)||[]).filter(a=>p.images.some(i=>i.url===a.url)&&media.some(m=>m.id===a.url.slice('/api/adult/media/'.length)&&m.productId===p.id));
  if(!gallery.length)reasons.push(p.id===pen.productId?'CANETA_VARIANTS_WITHOUT_CONFIRMED_PARENT_IDENTITY':'NO_VALIDATED_SKU_GALLERY');
  if(d){if(d.situacao!=='A')reasons.push('BLING_INACTIVE');if(d.formato!=='S'||p.variations.length)reasons.push('VARIANT_IDENTITY_AND_FULFILMENT_PENDING');if(!Number.isFinite(d.preco)||d.preco<=0)reasons.push('NO_VALID_PRICE');if(!Number.isSafeInteger(d.estoque?.saldoVirtualTotal))reasons.push('STOCK_NOT_PROVEN');else if(d.estoque.saldoVirtualTotal<=0)reasons.push('OUT_OF_STOCK');}
  if(REGULATORY[suffix(p.sku)])reasons.push('RE_703_NAMED_PRESENTATION_MANUFACTURER_OR_REGULARITY_NOT_CLEARED');
  if(/NOCUCEDIM|PERFUME DE CUECA|CHICOTE/i.test(d?.nome||p.name))reasons.push('EXACT_PACKAGING_OR_VARIANTS_UNCONFIRMED');
  if(p.sku==='3104000004846')reasons.push('SOURCE_LABEL_OBSCURED_BY_RETAIL_PRICE');
  if(p.sku==='3104000000816')reasons.push('TWO_BOTTLE_PRESENTATION_QUANTITY_UNCONFIRMED');
  const holds=held.filter(h=>h.product_id===p.id||p.sku&&h.sku===p.sku||p.blingId&&h.bling_id===p.blingId);
  // A later verified replacement resolves the old photographic hold only for
  // its own SKU. Physical-store holds or other reasons never auto-expire.
  for(const h of holds)if(!gallery.length||!/^Auditoria visual:|^Imagem comercial sem fotografia original|^Saldo disponível no Bling não positivo/.test(h.reason))reasons.push('EXISTING_HOLD: '+h.reason);
  if(!p.category.active||p.category.slug!=='sex-shop'||p.subcategory&&(!p.subcategory.active||p.subcategory.parentId!==p.categoryId))reasons.push('CATEGORY_LINK_INVALID');
  const eligible=reasons.length===0;
  const assessment=platformReviews.get(p.id);
  const ios=eligible&&assessment?.iosApproved===true;
  rows.push({id:p.id,sku:p.sku,name:p.name,blingId:d?String(d.id):p.blingId,erpName:d?.nome??null,erpActive:d?.situacao==='A',erpFormat:d?.formato??null,erpPrice:d?.preco??null,erpStock:d?.estoque?.saldoVirtualTotal??null,
   identityConfirmed:!!d&&!r.errors.length,validatedGallery:gallery.length>0,galleryUrls:gallery.map(a=>a.url),galleryEvidence:gallery.map(a=>({url:a.url,sha256:a.sha256,originalSha256:a.originalSha,evidence:a.evidence})),
   webEligible:eligible,webApproved:reasons.every(r=>r==='OUT_OF_STOCK'),iosEligible:ios,iosApproved:reasons.every(r=>r==='OUT_OF_STOCK')&&assessment?.iosApproved===true,androidEligible:eligible&&assessment?.androidApproved===true,webReasons:reasons,iosReasons:ios?[]:[...reasons,assessment?.iosReason??'PLATFORM_PRESENTATION_NOT_ASSESSED'],
   androidReasons:assessment?.androidApproved?[]:[assessment?.androidReason??'PLATFORM_PRESENTATION_NOT_ASSESSED'],
   regulatoryName:REGULATORY[suffix(p.sku)]??null,existingHolds:holds.map(h=>({reason:h.reason,productId:h.product_id})),
   freightMeasuresComplete:[p.weight,p.height,p.width,p.length].every(v=>Number(v)>0),allowedLocalFulfilment:['RETIRADA','MOTOTAXI'],
   previousApproval:approvals.some(a=>a.product_id===p.id),originalUrls:gallery.map(a=>({sha256:a.originalSha,url:(d?.midia?.imagens?.internas??[])[0]?.link??null}))});
 }
 const privateFile=path.join(dir,'commercial-286-publication-plan-private.json');protect(privateFile);fs.writeFileSync(privateFile,JSON.stringify({at:new Date().toISOString(),project:'sxohqngzypmxtmuulfoa',rows},null,2));
 const safe=rows.map(({originalUrls,...r})=>r),report={at:new Date().toISOString(),total:rows.length,identityConfirmed:rows.filter(r=>r.identityConfirmed).length,stockPositiveConfirmed:rows.filter(r=>r.identityConfirmed&&r.erpStock>0).length,outOfStockConfirmed:rows.filter(r=>r.identityConfirmed&&Number.isSafeInteger(r.erpStock)&&r.erpStock<=0).length,galleriesPreserved:208,validatedGalleryProducts:rows.filter(r=>r.validatedGallery).length,webEligible:rows.filter(r=>r.webEligible).length,iosEligible:rows.filter(r=>r.iosEligible).length,androidEligible:rows.filter(r=>r.androidEligible).length,rows:safe};
 fs.writeFileSync(path.join(out,'commercial-286-publication-plan.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({...report,rows:undefined}));
}finally{await db.$disconnect();}}
if(require.main===module)main().catch(e=>{console.error(JSON.stringify({error:e.name,code:e.code,message:e.name==='AssertionError'?e.message:'Official publication planning stopped; private data suppressed'}));process.exitCode=2;});
module.exports={REGULATORY};
