// Read the existing KA database/catalogue only. No customer data or media bytes.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm'),{parseEnv}=require('node:util');
const {PrismaClient}=require('@prisma/client'),ts=require('typescript');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'artifacts/home-adult-shortcut');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
function loadLine(){const mod={exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path.join(root,'backend/lib/product-line.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:mod.exports,module:mod});return mod.exports;}
async function audit(){
 const env=parseEnv(fs.readFileSync(path.join(root,'backend/.env'),'utf8')),url=new URL(env.DATABASE_URL);
 if(!(url.hostname==='db.sxohqngzypmxtmuulfoa.supabase.co'||url.hostname.endsWith('.pooler.supabase.com')&&decodeURIComponent(url.username)==='postgres.sxohqngzypmxtmuulfoa'))throw Error('Official KA database mismatch');
 url.searchParams.set('connection_limit','1');url.searchParams.set('pool_timeout','10');
 const db=new PrismaClient({datasources:{db:{url:url.href}},log:[]});
 try{
  const categories=await db.category.findMany({select:{id:true,name:true,slug:true,active:true,contentClassification:true,policyReviewStatus:true,distributionChannels:true,appStoreStatus:true}});
  const products=await db.product.findMany({select:{id:true,name:true,sku:true,blingId:true,slug:true,price:true,promotionalPrice:true,stock:true,active:true,publicationStatus:true,policyReviewStatus:true,contentClassification:true,distributionChannels:true,appStoreStatus:true,purchaseMode:true,categoryId:true,subcategoryId:true,category:{select:{slug:true,name:true,contentClassification:true}},subcategory:{select:{slug:true,name:true,contentClassification:true}},images:{select:{url:true}},variations:{where:{active:true},select:{imageUrl:true,stock:true,sku:true}}}});
  const media=await db.adultMedia.findMany({select:{id:true,productId:true,sourceHash:true,sourceRetiredAt:true,bucket:true}});
  const byHash=new Map(media.map(m=>[m.sourceHash,m])),line=loadLine();
  const isAdult=p=>[p.contentClassification,p.category?.contentClassification,p.subcategory?.contentClassification].some(x=>['ADULT_PRODUCT','SEXUALLY_EXPLICIT'].includes(x))||line.isAdultCatalogProduct({name:p.name,categorySlug:p.category?.slug,categoryName:p.category?.name,subcategorySlug:p.subcategory?.slug,subcategoryName:p.subcategory?.name});
  const adult=products.filter(isAdult),normal=products.filter(p=>!isAdult(p)),normalUrls=new Set(normal.flatMap(p=>[...p.images.map(i=>i.url),...p.variations.map(v=>v.imageUrl).filter(Boolean)]));
  const sources=new Set(adult.flatMap(p=>[...p.images.map(i=>i.url),...p.variations.map(v=>v.imageUrl).filter(Boolean)]));
  const snapshot=JSON.parse(fs.readFileSync(path.join(root,'backend/data/produtos-bling.json'),'utf8'));const entries=Array.isArray(snapshot)?snapshot:(snapshot.products||snapshot.produtos||snapshot.data||[]);
  const bling=new Map(entries.map(p=>[String(p.sku||p.codigo||''),p]));
  const reasonCounts={},rows=[];for(const p of adult){
   const urls=[...p.images.map(i=>i.url),...p.variations.map(v=>v.imageUrl).filter(Boolean)];const safe=urls.length>0&&urls.every(u=>byHash.get(sha(u))?.sourceRetiredAt);
   const price=Number(p.price),stock=p.stock>0||p.variations.some(v=>v.stock>0),b=bling.get(p.sku);const reasons=[];
   if(!p.active)reasons.push('INACTIVE');if(!(Number.isFinite(price)&&price>0))reasons.push('INVALID_PRICE');if(!stock)reasons.push('NO_STOCK');
   if(p.publicationStatus!=='PUBLISHED')reasons.push('NOT_PUBLISHED');if(p.policyReviewStatus!=='APPROVED')reasons.push('POLICY_REVIEW');if(!p.distributionChannels.includes('WEB_FULL'))reasons.push('WEB_CHANNEL_NOT_ALLOWED');
   if(!safe)reasons.push('PRIVATE_MEDIA_NOT_READY');if(!b)reasons.push('ERP_SNAPSHOT_MATCH_MISSING');
   for(const r of reasons)reasonCounts[r]=(reasonCounts[r]||0)+1;
   rows.push({id:p.id,name:p.name,sku:p.sku,blingId:p.blingId,price,stock:p.stock,active:p.active,publicationStatus:p.publicationStatus,policyReviewStatus:p.policyReviewStatus,categorySlug:p.category?.slug,subcategorySlug:p.subcategory?.slug,contentClassification:p.contentClassification,distributionChannels:p.distributionChannels,appStoreStatus:p.appStoreStatus,imageReferences:urls.length,allMediaPrivateAndRetired:safe,erpSnapshotMatched:!!b,reasons,commercialCandidate:reasons.length===0});
  }
  const statuses={},states={};for(const p of adult)statuses[p.publicationStatus]=(statuses[p.publicationStatus]||0)+1;
  for(const e of await db.ageVerification.groupBy({by:['status'],where:{provider:'didit'},_count:{_all:true}}))states[e.status]=e._count._all;
  const report={at:new Date().toISOString(),readOnly:true,databaseProject:'sxohqngzypmxtmuulfoa',totalProducts:products.length,adultProducts:adult.length,activeAdultProducts:adult.filter(p=>p.active).length,validPrice:rows.filter(p=>p.price>0&&Number.isFinite(p.price)).length,positiveStock:adult.filter(p=>p.stock>0||p.variations.some(v=>v.stock>0)).length,validPriceAndStock:rows.filter(p=>p.price>0&&p.stock>0).length,privateImageReady:rows.filter(p=>p.allMediaPrivateAndRetired).length,commercialCandidates:rows.filter(p=>p.commercialCandidate).length,publicationStatuses:statuses,blockingReasons:reasonCounts,uniqueAdultSourceReferences:sources.size,sharedWithGeneralProducts:[...sources].filter(u=>normalUrls.has(u)).length,migratedMediaRows:media.length,retiredMediaRows:media.filter(m=>m.sourceRetiredAt).length,liveDiditStates:states,adultCategories:categories.filter(c=>c.slug==='sex-shop'||c.slug.startsWith('sex-shop-')),products:rows,personalDataIncluded:false};
  if(process.argv.includes('--storage-permissions')){
   const buckets=[...new Set(media.map(m=>m.bucket))],visibility=[];
   const metadata=await db.$transaction(async tx=>{await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');return tx.$queryRawUnsafe('SELECT id, public FROM storage.buckets WHERE id = ANY($1::text[])',buckets)});
   for(const role of ['anon','authenticated','service_role']){
    const count=await db.$transaction(async tx=>{await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');await tx.$executeRawUnsafe('SET LOCAL ROLE '+role);return tx.$queryRawUnsafe('SELECT count(*)::int AS visible FROM storage.objects WHERE bucket_id = ANY($1::text[])',buckets)});
    visibility.push({role,visibleObjects:count[0].visible});
   }
   const available=await db.$transaction(async tx=>{await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');return tx.$queryRawUnsafe('SELECT count(*)::int AS mapped, count(o.id)::int AS found FROM public.adult_media m LEFT JOIN storage.objects o ON o.bucket_id = m.bucket AND o.name = m."objectPath"')});
   report.privateStorage={checkedAt:new Date().toISOString(),readOnly:true,buckets:metadata,roleVisibility:visibility,mappedObjects:available[0].mapped,objectsFound:available[0].found,passed:metadata.length===buckets.length&&metadata.every(b=>b.public===false)&&visibility.filter(v=>v.role!=='service_role').every(v=>v.visibleObjects===0)&&available[0].mapped===available[0].found};
  }
  if(process.argv.includes('--probe-public')){let cursor=0;const queue=[...sources].filter(u=>{try{const x=new URL(u);return x.origin==='https://sxohqngzypmxtmuulfoa.supabase.co'&&x.pathname.startsWith('/storage/v1/object/public/')}catch{return false}}),results=[];
   await Promise.all(Array.from({length:4},async()=>{while(cursor<queue.length){const u=queue[cursor++];try{const r=await fetch(u,{method:'HEAD',redirect:'manual',signal:AbortSignal.timeout(10000)});results.push({sourceHash:sha(u),status:r.status,publiclyAccessible:r.ok});await r.body?.cancel()}catch{results.push({sourceHash:sha(u),status:null,publiclyAccessible:null})}}}));
   report.publicOriginProbe={checked:results.length,accessible:results.filter(r=>r.publiclyAccessible===true).length,closed:results.filter(r=>r.publiclyAccessible===false).length,unavailable:results.filter(r=>r.publiclyAccessible===null).length,results};
  }
  fs.writeFileSync(path.join(out,'adult-storefront-audit.json'),JSON.stringify(report,null,2)+'\n');const {products:_,adultCategories:cats,...summary}=report;delete summary.publicOriginProbe;console.log(JSON.stringify({...summary,adultCategories:cats.map(c=>({name:c.name,slug:c.slug,active:c.active})),publicOriginProbe:report.publicOriginProbe?{checked:report.publicOriginProbe.checked,accessible:report.publicOriginProbe.accessible,closed:report.publicOriginProbe.closed,unavailable:report.publicOriginProbe.unavailable}:undefined}));
 }finally{await db.$disconnect()}
}
audit().catch(e=>{console.error(JSON.stringify({error:'KA adult catalogue read audit failed',type:e?.constructor?.name,code:/^[A-Z0-9_]{1,40}$/.test(e?.code||'')?e.code:undefined}));process.exitCode=2});
