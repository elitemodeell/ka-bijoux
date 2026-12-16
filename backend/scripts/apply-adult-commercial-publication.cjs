// User-authorized commercial launch in the existing official KA catalogue.
// Exact SKUs only. No ERP writes, asset changes, invented inventory or KYC edits.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process');
const {createClient}=require('@supabase/supabase-js'),{context}=require('./adult-commercial-context.cjs'),{reader}=require('./lib/adult-official-bling-reader.cjs'),{protect}=require('./lib/private-local-file.cjs');
const sha=x=>crypto.createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
const migration='20261216014500_adult_reviewed_gallery_publication';
async function main(){const c=context(),{root,out,env,db}=c,dir=path.join(root,'artifacts/adult-media'),apply=process.argv.includes('--apply');try{
 const plan=JSON.parse(fs.readFileSync(path.join(dir,'commercial-286-publication-plan-private.json'))),assets=JSON.parse(fs.readFileSync(path.join(dir,'commercial-286-assets-verified.json')));
 assert.equal(plan.project,'sxohqngzypmxtmuulfoa');assert.equal(assets.project,plan.project);assert.equal(plan.rows.length,286);assert.equal(assets.rows.filter(r=>r.ready).length,173);
 assert(Date.now()-Date.parse(assets.completedAt)<24*3600000);
 const storage=createClient(env.SUPABASE_URL,env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}}).storage,bucket=await storage.getBucket('adult-products-private');assert(!bucket.error&&!bucket.data.public);
 const products=await db.product.findMany({include:{images:{orderBy:[{order:'asc'},{id:'asc'}]},variations:{orderBy:[{order:'asc'},{id:'asc'}]}}});
 const immutable=JSON.parse(fs.readFileSync(path.join(dir,'commercial-286-before.json'))).products;
 for(const b of immutable){const p=products.find(p=>p.id===b.id);assert(p);assert.equal(sha(p.images),sha(b.images),'Gallery changed since review');assert.equal(sha(p.variations),sha(b.variations),'Variation changed since review');}
 const stockRows=plan.rows.filter(r=>r.identityConfirmed&&r.erpFormat==='S');
 const read=await reader(c),fresh=new Map();
 for(let start=0;start<stockRows.length;start+=20){const batch=stockRows.slice(start,start+20),list=await read('/produtos?'+new URLSearchParams([['limite','100'],['criterio','5'],...batch.map(p=>['codigos[]',p.sku])]));
  for(const p of batch){const matches=list.filter(d=>d.codigo===p.sku&&String(d.id)===p.blingId);assert.equal(matches.length,1,'Live SKU identity changed');const d=matches[0];assert.equal(d.formato,'S');assert(Number.isFinite(d.preco)&&d.preco>=0&&Number.isSafeInteger(d.estoque?.saldoVirtualTotal));fresh.set(p.id,{sku:p.sku,blingId:p.blingId,price:d.preco,stock:d.estoque.saldoVirtualTotal,active:d.situacao==='A',format:'S',observedAt:new Date().toISOString(),source:'official-backend-Bling'});}
  await new Promise(r=>setTimeout(r,400));
 }
 const note='Revisão comercial delegada pelo responsável KA Bijoux: SKU/ID, situação, preço e saldo atuais conferidos no OAuth oficial Bling; fonte fotográfica original e imagem privada verificadas por SHA-256; apenas galeria corrigida comprovada autorizada. Publicação WEB_FULL independente do iOS/Android. Produtos com medida sanitária potencial aplicável ou identidade não esclarecida continuam retidos. Fotografias e variações preservadas.';
 const reportFile=path.join(out,'commercial-286-publication-applied.json'),report=fs.existsSync(reportFile)?JSON.parse(fs.readFileSync(reportFile)):{at:new Date().toISOString(),project:plan.project,results:[],migration:null,erpWrites:false,galleriesChanged:false,ageSecurityChanged:false,androidChanged:false};
 if(!apply){console.log(JSON.stringify({dryRun:true,freshSimpleSkus:fresh.size,commercialApprovals:plan.rows.filter(p=>p.webApproved).length,inStockPlanned:plan.rows.filter(p=>p.webEligible).length,iosExistingPreserved:true}));return;}
 const snapshot=path.join(dir,'commercial-286-all-products-before-application.json');if(!fs.existsSync(snapshot)){protect(snapshot);fs.writeFileSync(snapshot,JSON.stringify(products));}
 const history=await db.$queryRawUnsafe('SELECT migration_name,checksum,finished_at,rolled_back_at FROM public._prisma_migrations ORDER BY migration_name');
 const sql=fs.readFileSync(path.join(root,'backend/prisma/migrations',migration,'migration.sql'),'utf8');
 if(!history.some(r=>r.migration_name===migration&&r.finished_at&&!r.rolled_back_at)){
  const old=await db.$queryRawUnsafe("SELECT pg_get_functiondef('ka_catalog_private.require_original_photo_for_publication()'::regprocedure) AS sql");const fnFile=path.join(dir,'commercial-286-publication-guard-before.json');if(!fs.existsSync(fnFile)){protect(fnFile);fs.writeFileSync(fnFile,JSON.stringify({history,function:old[0].sql}));}
  const end=sql.indexOf('END $$;')+'END $$;'.length;assert(end>10);
  if(!old[0].sql.includes(sql.split('$$')[1])) {
    const saved=JSON.parse(fs.readFileSync(fnFile));assert.equal(old[0].sql,saved.function,'Publication function changed outside this release');
    await db.$transaction(async tx=>{await tx.$executeRawUnsafe(sql.slice(0,end));await tx.$executeRawUnsafe('REVOKE ALL ON FUNCTION ka_catalog_private.require_original_photo_for_publication() FROM PUBLIC,anon,authenticated');await tx.$executeRawUnsafe('GRANT EXECUTE ON FUNCTION ka_catalog_private.require_original_photo_for_publication() TO service_role');},{timeout:30000});
  }
  // Prisma migration bookkeeping uses the already configured session pooler,
  // not the transaction pooler used by normal application reads.
  const direct=new URL(env.DIRECT_URL);assert(direct.hostname==='aws-1-sa-east-1.pooler.supabase.com'&&direct.port==='5432'&&decodeURIComponent(direct.username)==='postgres.sxohqngzypmxtmuulfoa');
  const resolved=spawnSync(process.execPath,[path.join(root,'backend/node_modules/prisma/build/index.js'),'migrate','resolve','--applied',migration,'--schema','prisma/schema.prisma'],{cwd:path.join(root,'backend'),env:{...process.env,DATABASE_URL:env.DATABASE_URL,DIRECT_URL:env.DIRECT_URL},windowsHide:true,encoding:'utf8',timeout:60000});assert.equal(resolved.status,0,'Reviewed function applied; Prisma history recording failed, do not repeat blindly');
 }
 const recorded=await db.$queryRawUnsafe('SELECT checksum,finished_at FROM public._prisma_migrations WHERE migration_name=$1 AND rolled_back_at IS NULL',migration);assert.equal(recorded.length,1);assert.equal(recorded[0].checksum,sha(sql));assert(recorded[0].finished_at);report.migration={name:migration,sha256:sha(sql),recorded:true};fs.writeFileSync(reportFile,JSON.stringify(report,null,2));
 const withOrders=new Set((await db.orderItem.findMany({where:{productId:{in:[...fresh.keys()]}},select:{productId:true},distinct:['productId']})).map(r=>r.productId));
 for(const row of plan.rows){const proof=fresh.get(row.id);if(!proof||report.results.some(r=>r.id===row.id))continue;
  const b=products.find(p=>p.id===row.id),verified=assets.rows.find(a=>a.id===row.id&&a.ready),approve=row.webApproved&&verified&&proof.active&&proof.price>0;
  const stock=withOrders.has(b.id)?Math.min(b.stock,proof.stock):proof.stock;
  const result=await db.$transaction(async tx=>{
   const p=await tx.product.findUniqueOrThrow({where:{id:b.id},include:{images:{orderBy:[{order:'asc'},{id:'asc'}]},variations:{orderBy:[{order:'asc'},{id:'asc'}]}}});assert.equal(p.updatedAt.toISOString(),b.updatedAt.toISOString(),'Product changed before commercial reconciliation');assert.equal(sha(p.images),sha(b.images));assert.equal(p.variations.length,0);
   const data={stock,price:proof.price,blingId:proof.blingId,importedAt:new Date()};
   if(!proof.active){Object.assign(data,{active:false,publicationStatus:'HIDDEN'});}
   if(approve){
    const gs=verified.galleries,original=gs[0];assert(gs.length>0);assert(gs.every(g=>p.images.some(i=>i.url===g.url)));
    await tx.$executeRaw`INSERT INTO ka_catalog_private.photo_publication_approvals (product_id,bling_id,sku,original_photo_url,original_photo_sha256,provenance_evidence,approved_image_urls,fidelity_evidence)
     VALUES (${p.id},${proof.blingId},${p.sku},${original.originalSourceUrl},${original.originalSha256},${'Exact current SKU/ID original Bling photo bytes matched SHA-256; authorized KA photographic gallery receipts retained.'},${gs.map(g=>g.url)}::text[],${'Previously completed individual original/campaign comparison; current source and private object hashes rechecked. Legacy history stays private and unapproved.'})
     ON CONFLICT (product_id) DO UPDATE SET bling_id=EXCLUDED.bling_id,sku=EXCLUDED.sku,original_photo_url=EXCLUDED.original_photo_url,original_photo_sha256=EXCLUDED.original_photo_sha256,provenance_evidence=EXCLUDED.provenance_evidence,approved_image_urls=EXCLUDED.approved_image_urls,fidelity_evidence=EXCLUDED.fidelity_evidence,approved_at=now(),revoked_at=NULL`;
    // Keep factual manager/label information; remove unsupported efficacy,
    // material and clinical claims from old generated descriptions only.
    const trustedCopy=p.researchSources?.type==='AUTHORIZED_KA_BLING_AND_USER_CAMPAIGN';
    const description=trustedCopy?p.description:`${p.name}. Produto e apresentação conforme as fotografias oficiais. Consulte na embalagem as instruções e os cuidados do fabricante.`;
    Object.assign(data,{active:true,publicationStatus:'PUBLISHED',purchaseMode:'SINGLE',policyReviewStatus:'APPROVED',contentClassification:'ADULT_PRODUCT',distributionChannels:[...new Set([...p.distributionChannels,'ADMIN','WEB_FULL'])],policyReviewedAt:new Date(),policyReviewedBy:'KA user-delegated commercial review',policyReviewNotes:note,description});
    const holds=await tx.$queryRaw`SELECT product_id,reason FROM ka_catalog_private.commercial_holds WHERE released_at IS NULL AND (product_id=${p.id} OR sku=${p.sku} OR bling_id=${proof.blingId})`;
    for(const h of holds){assert(/^Auditoria visual:|^Imagem comercial sem fotografia original|^Saldo disponível no Bling não positivo/.test(h.reason),'A physical or unresolved commercial hold cannot be overridden');await tx.$executeRaw`UPDATE ka_catalog_private.commercial_holds SET released_at=now(),release_note=${h.reason.startsWith('Saldo')?'Inventory reconciled with exact live Bling balance. Actual non-positive stock continues to prevent listing/purchase; redundant review hold removed so a genuine replenishment can synchronize normally.':'Resolved by current exact SKU Bling reconciliation and verified replacement gallery; commercial launch explicitly authorized by KA owner.'} WHERE product_id=${h.product_id} AND released_at IS NULL`;}
   }
   const a=await tx.product.update({where:{id:p.id},data});if(approve)assert(a.active&&a.publicationStatus==='PUBLISHED'&&a.purchaseMode==='SINGLE','Publication guard rejected SKU '+p.sku);
   await tx.adminAuditLog.create({data:{action:'ADULT_BLING_RECONCILED',resource:'PRODUCT',resourceId:p.id,metadata:{proof,operator:'KA owner delegated commercial launch',before:{price:String(p.price),stock:p.stock},after:{price:String(a.price),stock:a.stock},localOrdersPreserved:withOrders.has(p.id),commercialApproval:Boolean(approve),galleriesPreserved:true}}});
   if(approve)await tx.adminAuditLog.create({data:{action:'ADULT_WEB_APPROVE',resource:'PRODUCT',resourceId:p.id,metadata:{notes:note,galleryEvidence:verified.galleries.map(({originalSourceUrl,...g})=>g),previousStatus:p.policyReviewStatus,oldDescription:p.description,newDescription:data.description,distribution:'WEB_FULL',iosUnchanged:true,androidUnchanged:true,regulatoryChecks:row.regulatoryName===null}}});
   return{id:p.id,sku:p.sku,approved:Boolean(approve),publishedWeb:Boolean(approve&&stock>0),stockBefore:p.stock,stockAfter:a.stock,priceBefore:Number(p.price),priceAfter:Number(a.price),galleryCount:p.images.length,iosPreserved:p.distributionChannels.includes('APP_STORE')};
  },{isolationLevel:'Serializable',timeout:30000});report.results.push(result);fs.writeFileSync(reportFile,JSON.stringify(report,null,2));if(report.results.length%25===0)console.log(JSON.stringify({reconciled:report.results.length,webApprovals:report.results.filter(r=>r.approved).length}));
 }
 const approvedIds=report.results.filter(r=>r.approved).map(r=>r.id),categories=await db.product.findMany({where:{id:{in:approvedIds}},select:{categoryId:true,subcategoryId:true}});
 for(const id of new Set(categories.flatMap(p=>[p.categoryId,p.subcategoryId]).filter(Boolean))){const cat=await db.category.findUniqueOrThrow({where:{id}});await db.category.update({where:{id},data:{policyReviewStatus:'APPROVED',distributionChannels:[...new Set([...cat.distributionChannels,'WEB_FULL'])],policyReviewedAt:new Date(),policyReviewedBy:'KA user-delegated commercial review',policyReviewNotes:note}});}
 const after=await db.product.findMany({include:{images:{orderBy:[{order:'asc'},{id:'asc'}]},variations:{orderBy:[{order:'asc'},{id:'asc'}]}}}),allBefore=JSON.parse(fs.readFileSync(snapshot));assert.equal(after.length,allBefore.length);
 for(const b of allBefore){const a=after.find(a=>a.id===b.id);assert(a);assert.equal(sha(a.images),sha(b.images));assert.equal(sha(a.variations),sha(b.variations));if(!plan.rows.some(r=>r.id===b.id))assert.equal(sha(a),sha(b),'Unrelated main store record changed');}
 report.completedAt=new Date().toISOString();report.applied=true;report.webApproved=report.results.filter(r=>r.approved).length;report.webInStock=report.results.filter(r=>r.publishedWeb).length;report.allProductImagesAndVariationsPreserved=true;report.mainStoreProductsPreserved=true;report.globalWebFlagsChanged=false;report.iosReleased=2;fs.writeFileSync(reportFile,JSON.stringify(report,null,2));console.log(JSON.stringify({...report,results:undefined}));
}finally{await db.$disconnect();}}
main().catch(e=>{console.error(JSON.stringify({stopped:true,error:e.name,code:e.code,message:e.name==='AssertionError'?e.message:'Official transaction stopped; completed rows recorded, no automatic retries'}));process.exitCode=2;});
