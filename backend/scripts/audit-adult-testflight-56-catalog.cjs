// Fresh official ERP reads only; no commercial, image or publication writes.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {context}=require('./adult-commercial-context.cjs'),{reader}=require('./lib/adult-official-bling-reader.cjs');
async function main(){const ctx=context(),{db,out}=ctx,load=f=>JSON.parse(fs.readFileSync(path.join(out,f),'utf8')),dossier=load('adult-supplier-recovery-dossier.json');try{
const completed=[...['adult-image-private-staging-receipt.json','adult-nongenerative-private-staging-receipt.json'].flatMap(f=>load(f).products.filter(p=>p.galleryApplied).map(p=>p.productId)),load('adult-pen-private-gallery-receipt.json').productId];assert.equal(new Set(completed).size,107);
const ids=[...new Set([...completed,...dossier.products.map(p=>p.productId)])];assert.equal(ids.length,198);
const products=await db.product.findMany({where:{id:{in:ids}},include:{images:{orderBy:{order:'asc'}},variations:true,category:true,subcategory:true}});assert.equal(products.length,198);
const read=await reader(ctx),rows=[],seen=new Map();let blocked=false;
const history=JSON.parse(fs.readFileSync(path.join(ctx.root,'artifacts/adult-media/ADULT_REMAINING_DEEP_RESEARCH_PRIVATE.json'),'utf8')),known=history.products.flatMap(p=>p.details??[]),priorFile=path.join(out,'testflight-56-commercial-catalog-audit.json'),prior=fs.existsSync(priorFile)?JSON.parse(fs.readFileSync(priorFile,'utf8')).products:[];
const save=()=>fs.writeFileSync(path.join(out,'testflight-56-commercial-catalog-audit.json'),JSON.stringify({at:new Date().toISOString(),project:'sxohqngzypmxtmuulfoa',readOnly:true,complete:rows.length===198,expectedProducts:198,checked:rows.length,correctedGalleries:107,pendingGalleries:91,newGalleriesApplied:0,saleReleased:false,erpWrites:false,products:rows,readyForCommercialApproval:rows.filter(p=>p.technicalBlockers.length===0).length},null,2));
for(const p of products){const old=prior.find(x=>x.id===p.id),candidate=p.blingId??known.find(d=>p.sku&&d.codigo===p.sku)?.id;
if(old?.identityConfirmed&&Date.now()-Date.parse(old.observedAt)<3600000){rows.push(old);save();continue;}
let live=null,error=null;if(candidate&&p.sku&&!blocked){try{if(!seen.has(String(candidate)))seen.set(String(candidate),await read('/produtos/'+candidate));live=seen.get(String(candidate));}catch(e){error=/^ERP HTTP \d+$/.test(e.message)?e.message:e.name;if(/HTTP (401|403)/.test(error))blocked=true;}await new Promise(r=>setTimeout(r,420));}
const stock=live?.estoque?.saldoVirtualTotal,identity=!!live&&String(live.id)===String(candidate)&&live.codigo===p.sku,price=live?Number(live.preco):null,reg=dossier.products.find(x=>x.productId===p.id)?.regulatory,blockers=[];
if(!p.blingId)blockers.push('LOCAL_ERP_LINK_REQUIRES_PROVENANCE_APPROVAL');
if(!identity)blockers.push(live?'ERP_SKU_ID_MISMATCH':p.blingId?'ERP_LIVE_READ_UNCONFIRMED':'ERP_ID_NOT_PROVEN');
if(!completed.includes(p.id))blockers.push('GALLERY_PENDING_SOURCE_AND_PERMISSION');
if(!p.images.length||p.images.some(i=>!i.url.startsWith('/api/adult/media/')))blockers.push('PRIVATE_GALLERY_MAPPING_UNCONFIRMED');
if(!live||live.situacao!=='A')blockers.push('ERP_ACTIVE_STATUS_UNCONFIRMED');
if(!Number.isFinite(stock))blockers.push('ERP_STOCK_UNCONFIRMED');else if(stock<=0)blockers.push('ERP_OUT_OF_STOCK');else if(stock!==p.stock)blockers.push('LOCAL_STOCK_DIFFERS_FROM_ERP');
if(!live||!(price>0)||price!==Number(p.price))blockers.push('ERP_PRICE_UNCONFIRMED_OR_DIFFERENT');
if(live?.formato==='V'||p.variations.length)blockers.push('CHILD_VARIANT_COMMERCIAL_RECONCILIATION_REQUIRED');
if(reg?.annexNames.length)blockers.push('REGULATORY_MANUFACTURER_DOCUMENTS_REQUIRED');
if(['3104000004388','3104000001672','3104000001500'].includes(p.sku))blockers.push('EXACT_VARIANT_PACKAGING_REQUIRED');
// A corrected photograph never establishes regulatory clearance or sales approval.
blockers.push('ADMIN_COMMERCIAL_AND_REGULATORY_APPROVAL_REQUIRED');
rows.push({id:p.id,sku:p.sku,name:p.name,blingId:p.blingId,observedAt:live?new Date().toISOString():null,erpReadError:error,identityConfirmed:identity,erpName:live?.nome??null,erpFormat:live?.formato??null,erpActive:live?.situacao??null,erpImageCount:live?.midia?.imagens?.externas?.length??null,erpPrice:price,localPrice:Number(p.price),pixPriceInvented:false,pixRule:'Existing checkout calculation unchanged; no inferred discount',erpStock:Number.isFinite(stock)?stock:null,localStock:p.stock,category:p.category?.name,subcategory:p.subcategory?.name??null,correctedGallery:completed.includes(p.id),galleryImages:p.images.length,active:p.active,publicationStatus:p.publicationStatus,distributionChannels:p.distributionChannels,purchaseMode:p.purchaseMode,policyReviewStatus:p.policyReviewStatus,technicalBlockers:blockers});save();if(rows.length%25===0)console.log(JSON.stringify({checked:rows.length,total:198,erpIdentities:rows.filter(p=>p.identityConfirmed).length}));}
assert(rows.every(p=>!p.active));save();console.log(JSON.stringify({checked:198,corrected:107,pending:91,erpIdentities:rows.filter(p=>p.identityConfirmed).length,erpErrors:rows.filter(p=>p.erpReadError).length,newGalleriesApplied:0,saleReleased:false}));
}finally{await db.$disconnect()}}
main().catch(e=>{console.error('Commercial audit stopped: '+e.name);process.exitCode=2});
