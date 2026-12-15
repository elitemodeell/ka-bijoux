// Apply only the reviewed visual change in the existing official private bucket.
// No ERP writes, prices, inventory, names, age checks, policies, flags or release.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {createClient}=require('@supabase/supabase-js'),{Prisma}=require('@prisma/client');
const {context}=require('./adult-commercial-context.cjs'),{protect}=require('./lib/private-local-file.cjs');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),json=x=>JSON.stringify(x,(_,v)=>typeof v==='bigint'?String(v):v);
const bucket='adult-products-private',accepted='NO_VISIBLE_DIVERGENCE_OBSERVED';
function core(p){const {images,updatedAt,...rest}=p;return json(rest)}
function retained(p){assert.equal(p.active,false,'Active product cannot enter this private draft operation');assert.equal(p.publicationStatus,'HIDDEN');assert.deepEqual(p.distributionChannels,['ADMIN']);assert.equal(p.purchaseMode,'REVIEW');assert(['REVIEW_REQUIRED','BLOCKED'].includes(p.policyReviewStatus));}
async function main(){const {root,out,env,db}=context(),dir=path.join(root,'artifacts/adult-media'),apply=process.argv.includes('--apply-private-gallery'),nonGenerative=process.argv.includes('--nongenerative');
 const manifestBytes=fs.readFileSync(path.join(out,nonGenerative?'adult-nongenerative-manifest.json':'adult-image-correction-manifest.json')),manifest=JSON.parse(manifestBytes),inventory=JSON.parse(fs.readFileSync(path.join(out,'adult-image-source-inventory.json'))),originals=JSON.parse(fs.readFileSync(path.join(out,'adult-image-original-files.json'))).extracted;
 assert.equal(manifest.project,'sxohqngzypmxtmuulfoa');assert.equal(inventory.project,manifest.project);
 if(nonGenerative&&fs.existsSync(path.join(out,'adult-recovered-identity-references.json')))for(const r of JSON.parse(fs.readFileSync(path.join(out,'adult-recovered-identity-references.json'))).products.filter(p=>p.identityApplied&&p.status==='REFERENCE_AVAILABLE')){Object.assign(inventory.products.find(p=>p.productId===r.productId),r);originals.push({sku:r.sku,file:path.join(root,r.file),sha256:r.sha256});}
 const assets=manifest.products.filter(a=>a.visualQA===accepted);assert(assets.length>0);assert.equal(new Set(assets.map(a=>a.sku)).size,assets.length);
 const storage=createClient(env.SUPABASE_URL,env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}}).storage;
 const safeFile=path.join(out,nonGenerative?(apply?'adult-nongenerative-private-staging-receipt.json':'adult-nongenerative-private-staging-plan.json'):(apply?'adult-image-private-staging-receipt.json':'adult-image-private-staging-plan.json'));
 if(apply&&fs.existsSync(safeFile))throw Error('A durable apply receipt already exists; inspect it instead of overwriting completed or partial work.');
 const receipt={at:new Date().toISOString(),project:manifest.project,bucket,apply,manifestSha256:hash(manifestBytes),products:[],saleReleased:false,commercialDataChanged:false,approvalsChanged:false,publicMediaCreated:false};
 try{
 if(nonGenerative){assert.equal(manifest.mode,'non-generative-sharp');assert.equal(manifest.generativeCalls,0);const prior=JSON.parse(fs.readFileSync(path.join(out,'adult-image-private-staging-receipt.json')));assert.equal(prior.completed,58);assert(assets.every(a=>!prior.products.some(p=>p.sku===a.sku)),'Previously accepted gallery cannot be changed');const oldProducts=await db.product.findMany({where:{id:{in:prior.products.map(p=>p.productId)}},select:{id:true,images:{select:{url:true}}}});assert.equal(oldProducts.length,58);for(const p of oldProducts){assert.equal(p.images.length,1);assert.equal(p.images[0].url,prior.products.find(x=>x.productId===p.id).url)}const previous=JSON.parse(fs.readFileSync(path.join(out,'adult-image-correction-manifest.json')));for(const p of prior.products){const a=previous.products.find(a=>a.sku===p.sku);assert(a);assert.equal(hash(fs.readFileSync(path.join(root,a.path))),a.sha256,'Approved original gallery file changed');}}
 const info=await storage.getBucket(bucket);assert(!info.error&&info.data?.public===false,'Existing private bucket required');
 const ids=assets.map(a=>{const i=inventory.products.find(p=>p.sku===a.sku);assert(i?.status==='REFERENCE_AVAILABLE'&&i.format==='S');return i.productId});
 const products=await db.product.findMany({where:{id:{in:ids}},include:{images:{orderBy:[{order:'asc'},{id:'asc'}]},variations:{orderBy:{id:'asc'}}}});assert.equal(products.length,assets.length);
 const snapshotFile=path.join(dir,`gallery-before-${receipt.manifestSha256.slice(0,16)}.json`);
 const oldMedia=await db.adultMedia.findMany({where:{productId:{in:ids}}});
 if(!fs.existsSync(snapshotFile)){protect(snapshotFile);fs.writeFileSync(snapshotFile,json({at:receipt.at,project:manifest.project,products,media:oldMedia}));}
 const snapshot=JSON.parse(fs.readFileSync(snapshotFile));assert.equal(snapshot.project,manifest.project);
 const plans=[];
 for(const a of assets){const p=products.find(p=>p.sku===a.sku),i=inventory.products.find(i=>i.sku===a.sku),o=originals.find(o=>o.sku===a.sku);assert(p&&o);assert.equal(p.id,i.productId);assert(!p.blingId||p.blingId===i.blingId,'ERP identity conflict');retained(p);assert(!p.variations.some(v=>v.imageUrl),'Variation gallery requires its own verified reference');
 const file=path.resolve(root,a.path);assert.equal(path.dirname(file),dir);assert.equal(hash(fs.readFileSync(file)),a.sha256);assert.equal(hash(fs.readFileSync(o.file)),a.originalSha256);
 const id=`${p.id}~gallery~${a.sha256}`,url=`/api/adult/media/${id}`,objectPath=`catalog/products/${p.id}/gallery/${a.sha256}.png`;
 plans.push({a,p,id,url,objectPath});
 }
 receipt.planned=plans.length;fs.writeFileSync(safeFile,JSON.stringify({...receipt,products:plans.map(({a,p,id,url,objectPath})=>({sku:a.sku,productId:p.id,id,url,objectPath,sha256:a.sha256,previousImageCount:p.images.length}))},null,2));
 if(!apply){console.log(JSON.stringify({dryRun:true,products:plans.length,privateBucketVerified:true,noWrites:true}));return;}
 for(const {a,p,id,url,objectPath} of plans){
  const bytes=fs.readFileSync(path.join(root,a.path));const old=await storage.from(bucket).download(objectPath);
  if(old.error){assert([400,404].includes(Number(old.error.statusCode))&&/not.?found|does not exist/i.test(old.error.message??''),'Private lookup failed');const upload=await storage.from(bucket).upload(objectPath,bytes,{upsert:false,contentType:'image/png',cacheControl:'0'});assert(!upload.error,'Private upload failed');}
  const readback=old.error?await storage.from(bucket).download(objectPath):old;assert(!readback.error&&readback.data);assert.equal(hash(Buffer.from(await readback.data.arrayBuffer())),a.sha256,'Private upload readback mismatch');
  const mapping=await db.adultMedia.findUnique({where:{id}});if(mapping)assert.equal(json({productId:mapping.productId,bucket:mapping.bucket,objectPath:mapping.objectPath,sourceHash:mapping.sourceHash}),json({productId:p.id,bucket,objectPath,sourceHash:hash(url)}));
  await db.$transaction(async tx=>{
   await tx.$queryRawUnsafe('SELECT id FROM public.products WHERE id = $1 FOR UPDATE',p.id);
   const before=await tx.product.findUniqueOrThrow({where:{id:p.id},include:{images:{orderBy:[{order:'asc'},{id:'asc'}]},variations:{orderBy:{id:'asc'}}}});retained(before);assert.equal(core(before),core(p),'Product changed during preparation');assert.equal(json(before.images),json(p.images),'Gallery changed during preparation');
   // Born-private output: no public origin exists to retire. This timestamp
   // records that property for the existing media readiness contract; it does
   // not assert deletion/revocation of the separate ERP reference photograph.
   if(!mapping)await tx.adultMedia.create({data:{id,productId:p.id,bucket,objectPath,sourceHash:hash(url),sourceRetiredAt:new Date()}});
   if(p.images.length){await tx.productImage.update({where:{id:p.images[0].id},data:{url,alt:p.name,order:0}});if(p.images.length>1)await tx.productImage.deleteMany({where:{id:{in:p.images.slice(1).map(i=>i.id)},productId:p.id}});}
   else await tx.productImage.create({data:{productId:p.id,url,alt:p.name,order:0}});
   const after=await tx.product.findUniqueOrThrow({where:{id:p.id},include:{images:{orderBy:[{order:'asc'},{id:'asc'}]},variations:{orderBy:{id:'asc'}}}});retained(after);assert.equal(core(after),core(before),'Nonvisual product fields changed');assert.equal(after.images.length,1);assert.equal(after.images[0].url,url);
   await tx.adminAuditLog.create({data:{action:'ADULT_IMAGE_CORRECTION_PRIVATE_DRAFT',resource:'PRODUCT',resourceId:p.id,metadata:{operator:'Codex — delegated visual correction',sku:p.sku,beforeImages:p.images,afterImages:after.images,bornPrivate:true,originalPhotoSha256:a.originalSha256,correctedSha256:a.sha256,method:nonGenerative?'NON_GENERATIVE_PHOTOGRAPHIC_TREATMENT':'BUILT_IN_IMAGE_GENERATION',recipe:nonGenerative?a.recipe:undefined,visualQA:a.visualQA,manifestSha256:receipt.manifestSha256,commercialApproval:false,policyApproval:false,photoPublicationApprovalChanged:false,saleReleased:false,pricesChanged:false,stockChanged:false,originalMediaPreserved:true}}});
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable,timeout:20000});
  receipt.products.push({sku:a.sku,productId:p.id,id,url,objectPath,sha256:a.sha256,privateReadbackVerified:true,galleryApplied:true,active:false,publicationStatus:'HIDDEN'});fs.writeFileSync(safeFile,JSON.stringify(receipt,null,2));console.log(JSON.stringify({privateGalleryApplied:a.sku,completed:receipt.products.length,total:plans.length}));
 }
 const finalBucket=await storage.getBucket(bucket);assert(!finalBucket.error&&finalBucket.data?.public===false);
 receipt.completedAt=new Date().toISOString();receipt.completed=receipt.products.length;fs.writeFileSync(safeFile,JSON.stringify(receipt,null,2));console.log(JSON.stringify({completed:receipt.completed,privateOnly:true,saleReleased:false,commercialFieldsPreserved:true}));
 }finally{await db.$disconnect()}
}
if(require.main===module)main().catch(e=>{console.error('Private gallery operation stopped: '+e.name+'; '+(e.code??'guard/error')+'; completed rows remain recorded; no sale release.');process.exitCode=2});
module.exports={core,retained,hash,json};
