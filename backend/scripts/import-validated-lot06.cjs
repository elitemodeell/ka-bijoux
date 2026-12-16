// Append verified user-owned campaigns to the OFFICIAL PRIVATE catalogue.
// No original/gallery deletion, stock/price update, commercial approval or
// platform release. New exact-SKU ERP records are private review drafts only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),sharp=require('sharp');
const {createClient}=require('@supabase/supabase-js');
const {context}=require('./adult-commercial-context.cjs'),{protect,protectBatch}=require('./lib/private-local-file.cjs');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex'),json=v=>JSON.stringify(v);
const identityNames={'4775':'Love Lub Lubrificante Hot','4797':'Hot Ball Plus Conforto','4398':'Excita Femme Cream Lub','4807':'Satisfaction Caps Caipirinha','4806':'Satisfaction Caps Smirnfuck','4798':'Satisfaction Caps Hot Redbull','4808':'Satisfaction Caps Tequila','4799':'Satisfaction Caps Viber Chocolate Avela','4791':'In Dolor Gel','4859':'SEXY BALLS OLHO DE TANDERA','4851':'SEXY BALLS 100 DOR 6X1','4847':'SEXY BALLS LOOPING FORSEXY'};
const categoryFor=name=>/PRESERVATIVO/.test(name)?'sub-preservativos':/JOGO/.test(name)?'cmr6c4ekq000nfu1prqi7msy1':/MASTURBADOR/.test(name)?'sub-masturbadores':/ANEL PENIANO/.test(name)?'sub-aneis':/VIBRADOR/.test(name)?'sub-vibradores':/PROTESE/.test(name)?'cmr6c4eph000rfu1pq77nead8':/ALGEMA|TAPA MAMILO/.test(name)?'cmr6c4ena000pfu1puxy7mx2v':/AROMATIZANTE|BALA GEL|BALA SPRAY|ENERGIA MUU/.test(name)?'sub-balas':/LUB|K-MED|K-INTRA|INTI LOOB/.test(name)?'sub-lubrificantes':'sub-geis';
const title=s=>s.toLocaleLowerCase('pt-BR').replace(/(^|\s|[-/])([a-zà-ÿ])/g,(_,space,char)=>space+char.toLocaleUpperCase('pt-BR'));
function copy(d,p){
 const cleaned=v=>typeof v==='string'?v.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim():'';
 let name=title(d.nome),description=cleaned(d.descricaoCurta),brand=d.marca||null,contents=null;
 if(/^LOVE LUB/.test(d.nome)){
  const variant=d.nome.replace(/^LOVE LUB\s*/,''),label=variant==='TUTTI-FRUIT'?'Tutti Frutti':title(variant);
  name=`Love Lub ${label} — 60 g`;brand='La Pimienta';contents='1 bisnaga de 60 g.';
  description=`Lubrificante corporal Love Lub, linha LapiLove, na variante ${label}. Apresentação individual de 60 g em bisnaga. Consulte as orientações de uso e conservação do fabricante na embalagem.`;
 }else if(/^BOLINHAS SEXY BABALUU/.test(d.nome)){
  const variant=title(d.nome.replace(/^BOLINHAS SEXY BABALUU\s*/,''));name=`Babaluu ${variant} — Satisfaction Caps`;brand='Satisfaction Caps';
  description=`Babaluu na variante ${variant}, da linha Satisfaction Caps, na apresentação fotografada. Confira na embalagem a quantidade, as orientações de uso e os cuidados do fabricante. Não confundir com a linha Baba de Moça em bisnaga.`;
 }else if(!description){description=`${name}. Apresentação e variante conforme as fotografias do produto. Consulte na embalagem as instruções de uso e conservação do fabricante.`;}
 // No inferred composition, efficacy, dimensions, registration or expiry.
 return {name,description,brand,...(contents?{packageContents:contents}:{}),enrichmentStatus:'NEEDS_MANUAL_REVIEW',researchNotes:'Conferência fotográfica individual por SKU e embalagem. Informações técnicas não presentes na fonte não foram preenchidas. Revisão comercial e de distribuição permanece independente.',researchSources:{type:'AUTHORIZED_KA_BLING_AND_USER_CAMPAIGN',blingId:String(d.id),sku:d.codigo,observedAt:new Date().toISOString(),originalPhotoSha256:p.originalSourceSha256,campaignSha256:p.campaignSha256,visualDecision:'EXACT_SOURCE_COMPARISON_NO_OBVIOUS_MATERIAL_DIVERGENCE',technicalOrRegulatoryClaimsCertified:false}};
}
async function main(){const c=context(),{root,out,env,db}=c,dir=path.join(root,'artifacts/adult-media'),apply=process.argv.includes('--apply');
 const packageMode=process.argv.includes('--sku-package'),prefix=packageMode?'lot06-sku-package':'lot06';
 const receiptFile=path.join(out,prefix+'-private-import-receipt.json');
 try{
  const inv=JSON.parse(fs.readFileSync(path.join(out,packageMode?prefix+'-inventory.json':'lot06-image-inventory.json'))),research=JSON.parse(fs.readFileSync(path.join(out,prefix+'-source-research.json'))),decisions=JSON.parse(fs.readFileSync(path.join(root,'backend/data/'+prefix+'-visual-decisions.json'))),erp=JSON.parse(fs.readFileSync(path.join(dir,'LOT06_CURRENT_BLING_PRIVATE.json'))).products;
  const sourcePath=p=>{const file=packageMode?p.campaignPath:path.join(inv.root,p.filename);if(packageMode){const absolute=path.resolve(file),roots=[path.join(root,'artifacts/adult-media'),path.join(process.env.USERPROFILE,'Downloads','lote 06')];assert(roots.some(r=>absolute.toLowerCase().startsWith(path.resolve(r).toLowerCase()+path.sep)));}return file;};
 const expected=packageMode?decisions.approvedImageNumbers.length:100;assert(expected>0);
 const chosen=research.files.filter(p=>decisions.approvedImageNumbers.includes(p.number));assert.equal(chosen.length,expected);assert.equal(new Set(chosen.map(p=>p.sku)).size,expected);
  const storage=createClient(env.SUPABASE_URL,env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}}).storage;
  const bucket=await storage.getBucket('adult-products-private');assert(!bucket.error&&bucket.data.public===false);
  const receipt=fs.existsSync(receiptFile)?JSON.parse(fs.readFileSync(receiptFile)):{at:new Date().toISOString(),project:'sxohqngzypmxtmuulfoa',bucket:'adult-products-private',apply,photos:[],blocked:decisions.excluded,sourceFiles:packageMode?137:118,exactBinaryDuplicates:packageMode?0:1,originalFilesPreserved:true,oldGalleriesPreserved:true,commercialProductsReleased:0,distributionFlagsChanged:false};
  assert.equal(receipt.project,'sxohqngzypmxtmuulfoa');
  for(const p of chosen){const old=receipt.photos.find(x=>x.sku===p.sku&&x.applied);if(old)assert.equal(old.campaignSha256,p.campaignSha256,'Previously applied source changed; explicit new revision required');}
  if(apply&&receipt.completed===expected&&receipt.existingPricesStocksVariationsAndGalleriesVerified&&receipt.photos.length===expected){console.log(JSON.stringify({alreadyCompleted:true,completed:expected,additionalWrites:0,duplicateImagesCreated:0}));return;}
  const plans=[];
  for(const p of chosen){
   const d=erp.find(x=>x.sku===p.sku)?.data;assert(d&&d.codigo===p.sku&&String(d.id)===p.blingId&&d.formato==='S');assert(p.original&&fs.existsSync(path.join(root,p.original)));
   assert.equal(hash(fs.readFileSync(sourcePath(p))),p.campaignSha256);
   let matches=await db.product.findMany({where:{OR:[{sku:p.sku},{blingId:p.blingId}]},include:{images:{orderBy:[{order:'asc'},{id:'asc'}]},variations:true}});
   let reconcile=false;
   const reconciliation=packageMode?decisions.reconciliations?.[p.sku]:null;if(!matches.length&&reconciliation){matches=await db.product.findMany({where:{id:reconciliation.id,name:reconciliation.name,categoryId:'cat-sex-shop',sku:null,blingId:null},include:{images:{orderBy:[{order:'asc'},{id:'asc'}]},variations:true}});assert.equal(matches.length,1);reconcile=true;}
   if(!matches.length){const expected=identityNames[p.sku.slice(6).replace(/^0+/,'')];if(expected){matches=await db.product.findMany({where:{name:expected,categoryId:'cat-sex-shop',sku:null,blingId:null},include:{images:{orderBy:[{order:'asc'},{id:'asc'}]},variations:true}});reconcile=matches.length===1;}}
   assert(matches.length<=1,'Conflicting exact-SKU records');
   const product=matches[0];if(product){assert.equal(product.categoryId,'cat-sex-shop');assert(!product.active,'Never change an active gallery through this draft importer');assert.equal(product.variations.length,0,'A real variation needs its own verified binding');}
   const price=Number(d.preco),stock=Number(d.estoque?.saldoVirtualTotal);assert(Number.isFinite(price)&&price>=0&&Number.isSafeInteger(stock));
   const content=copy(d,p),override=packageMode?decisions.contentOverrides?.[p.sku]:null;if(override){assert.equal(override.originalSourceSha256,p.originalSourceSha256);assert(Object.keys(override.data).every(k=>['name','description','brand','packageContents'].includes(k)));Object.assign(content,override.data);}if(packageMode){Object.assign(content.researchSources,{packageSourceCampaignSha256:p.packageCampaignSha256??p.campaignSha256,photographicRepair:p.photographicRepair??null,erpParentId:d.variacao?.produtoPai?.id??null});if(decisions.commercialNotes?.[p.sku])content.researchNotes+=' '+decisions.commercialNotes[p.sku];}
   plans.push({p,d,product,reconcile,create:!product,productId:product?.id??'ka-bling-'+d.id,copy:content});
  }
  const planReport={at:new Date().toISOString(),project:receipt.project,apply,images:plans.length,skus:expected,existingRecords:plans.filter(p=>p.product).length,identityReconciliations:plans.filter(p=>p.reconcile).length,newPrivateErpDrafts:plans.filter(p=>p.create).length,records:plans.map(({p,productId,reconcile,create})=>({sku:p.sku,number:p.number,productId,reconcile,create,filename:p.filename,originalSha256:p.originalSourceSha256,campaignSha256:p.campaignSha256})),excluded:decisions.excluded,pricesOrStocksUpdated:false,salesReleased:false};
  planReport.negativeErpStocks=plans.filter(x=>x.d.estoque.saldoVirtualTotal<0).map(x=>({sku:x.p.sku,erpStock:x.d.estoque.saldoVirtualTotal,localStock:x.product?.stock??null,commercialRelease:false}));
  fs.writeFileSync(path.join(out,prefix+'-private-import-plan.json'),JSON.stringify(planReport,null,2));
  if(!apply){console.log(JSON.stringify({dryRun:true,images:expected,existing:planReport.existingRecords,reconciliations:planReport.identityReconciliations,newPrivateDrafts:planReport.newPrivateErpDrafts}));return;}
  const snapshot=path.join(dir,prefix+'-before-products.json');if(!fs.existsSync(snapshot)){protect(snapshot);fs.writeFileSync(snapshot,json(await db.product.findMany({include:{images:{orderBy:[{order:'asc'},{id:'asc'}]},variations:{orderBy:{id:'asc'}}}})));}
  for(const {p,d,product,reconcile,create,productId,copy:content} of plans){
   if(receipt.photos.some(x=>x.sku===p.sku&&x.applied))continue;
   const source=fs.readFileSync(sourcePath(p));
   const full=await sharp(source,{limitInputPixels:25000000}).rotate().resize(1400,1400,{fit:'inside',withoutEnlargement:true}).webp({quality:92}).toBuffer(),digest=hash(full);
   const thumbnails=await Promise.all([256,512].map(width=>sharp(full).resize(width,width,{fit:'inside',withoutEnlargement:true}).webp({quality:84}).toBuffer()));
   const id=`${productId}~gallery~${digest}`,url='/api/adult/media/'+id,objectPath=`catalog/products/${productId}/gallery/${digest}.webp`;
   for(const [suffix,bytes]of [['',full],['.thumb-256',thumbnails[0]],['.thumb-512',thumbnails[1]]]){
    const key=suffix?objectPath.replace(/\.webp$/,suffix+'.webp'):objectPath;
    const old=await storage.from('adult-products-private').download(key);
    if(old.error){assert([400,404].includes(Number(old.error.statusCode))&&/not.?found|does not exist/i.test(old.error.message??''));const upload=await storage.from('adult-products-private').upload(key,bytes,{upsert:false,contentType:'image/webp',cacheControl:'0'});assert(!upload.error);}
    const readback=old.error?await storage.from('adult-products-private').download(key):old;assert(!readback.error);assert.equal(hash(Buffer.from(await readback.data.arrayBuffer())),hash(bytes),'Private object readback mismatch');
   }
   await db.$transaction(async tx=>{
    let current;
    if(create){
     const collision=await tx.product.count({where:{OR:[{sku:p.sku},{blingId:p.blingId}]}});assert.equal(collision,0);
     current=await tx.product.create({data:{id:productId,sku:p.sku,blingId:p.blingId,slug:'ka-bling-'+p.sku,...content,price:Number(d.preco),stock:d.estoque.saldoVirtualTotal,weight:0,height:0,width:0,length:0,categoryId:'cat-sex-shop',subcategoryId:categoryFor(d.nome),active:false,publicationStatus:'PENDING_REVIEW',purchaseMode:'REVIEW',distributionChannels:['ADMIN'],contentClassification:'ADULT_PRODUCT',policyReviewStatus:'REVIEW_REQUIRED',appStoreStatus:'PLAY_REVIEW_REQUIRED',playStoreStatus:'PLAY_BLOCKED',importSource:'BLING',importedAt:new Date(),featured:false,isNew:false,ean:d.gtin||null}});
    }else{
     const before=await tx.product.findUniqueOrThrow({where:{id:productId},include:{images:{orderBy:[{order:'asc'},{id:'asc'}]}}});
     assert.equal(String(before.price),String(product.price));assert.equal(before.stock,product.stock);assert(!before.active&&before.purchaseMode==='REVIEW');assert.equal(json(before.images),json(product.images));
     current=await tx.product.update({where:{id:productId},data:{...content,...(reconcile?{sku:p.sku,blingId:p.blingId}:{})}});
     assert.equal(current.stock,product.stock);assert.equal(String(current.price),String(product.price));
    }
    await tx.adultMedia.upsert({where:{id},create:{id,productId,bucket:'adult-products-private',objectPath,sourceHash:hash(url),sourceRetiredAt:new Date()},update:{}});
    const count=await tx.productImage.count({where:{productId}});const exists=await tx.productImage.findFirst({where:{productId,url}});
    if(!exists)await tx.productImage.create({data:{productId,url,alt:content.name,order:count}});
    await tx.adminAuditLog.create({data:{action:packageMode?'KA_LOT06_SKU_PACKAGE_PRIVATE_CAMPAIGN_IMPORTED':'KA_LOT06_PRIVATE_CAMPAIGN_IMPORTED',resource:'PRODUCT',resourceId:productId,metadata:{sku:p.sku,blingId:p.blingId,sourceFilename:p.filename,sourceCampaignSha256:p.campaignSha256,originalSourceSha256:p.originalSourceSha256,privateOutputSha256:digest,preservedPreviousImages:product?.images.map(i=>i.url)??[],identityReconciled:reconcile,newPrivateErpDraft:create,existingPricesAndStocksPreserved:true,newDraftCommercialValuesFromErp:create,originalAssetPreserved:true,sourceBytesNotGenerativelyModified:true,commercialApproval:false,iosApproval:false}}});
   },{isolationLevel:'Serializable',timeout:30000});
   receipt.photos.push({sku:p.sku,number:p.number,productId,url,objectPath,sha256:digest,campaignSha256:p.campaignSha256,originalSourceSha256:p.originalSourceSha256,filename:p.filename,...(packageMode?{packageCampaignSha256:p.packageCampaignSha256??p.campaignSha256,photographicRepair:p.photographicRepair??null}:{}),fullBytes:full.length,thumbnail256Bytes:thumbnails[0].length,thumbnail512Bytes:thumbnails[1].length,newPrivateErpDraft:create,identityReconciled:reconcile,applied:true});
   fs.writeFileSync(receiptFile,JSON.stringify(receipt,null,2));console.log(JSON.stringify({imported:receipt.photos.length,total:expected,sku:p.sku,privateOnly:true}));
  }
  const before=JSON.parse(fs.readFileSync(snapshot)),after=await db.product.findMany({include:{images:{orderBy:[{order:'asc'},{id:'asc'}]},variations:{orderBy:{id:'asc'}}}});
  for(const b of before){const a=after.find(a=>a.id===b.id);assert(a);assert.equal(String(a.price),String(b.price));assert.equal(String(a.promotionalPrice),String(b.promotionalPrice));assert.equal(a.stock,b.stock);assert.equal(json(a.variations),json(b.variations));for(const i of b.images)assert(a.images.some(j=>j.id===i.id&&j.url===i.url&&j.order===i.order));if(!receipt.photos.some(p=>p.productId===a.id))assert.equal(json(a),json(b));}
  const final=await storage.getBucket('adult-products-private');assert(!final.error&&!final.data.public);
  receipt.completedAt=new Date().toISOString();receipt.completed=receipt.photos.length;receipt.existingPricesStocksVariationsAndGalleriesVerified=true;receipt.publicObjectsCreated=0;fs.writeFileSync(receiptFile,JSON.stringify(receipt,null,2));console.log(JSON.stringify({completed:receipt.completed,newDrafts:receipt.photos.filter(p=>p.newPrivateErpDraft).length,identitiesReconciled:receipt.photos.filter(p=>p.identityReconciled).length,originalGalleryPreserved:true,salesReleased:0}));
 }finally{await db.$disconnect()}}
main().catch(e=>{console.error(JSON.stringify({stopped:true,error:e.name,code:e.code,message:e.name==='AssertionError'?e.message:'Private import stopped; completed rows are recorded; no automatic sale release.'}));process.exitCode=2});
