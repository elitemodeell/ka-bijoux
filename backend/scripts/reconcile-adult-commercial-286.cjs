// Existing official KA repository, database and authorized Bling OAuth. Read
// phase keeps source details/URLs private; no credentials or ERP writes.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {context}=require('./adult-commercial-context.cjs'),{reader}=require('./lib/adult-official-bling-reader.cjs'),{protect}=require('./lib/private-local-file.cjs');
const hash=x=>crypto.createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
async function main(){const ctx=context(),{root,out,db}=ctx,privateDir=path.join(root,'artifacts/adult-media'),file=path.join(privateDir,'commercial-286-live-bling.json');try{
 const products=await db.product.findMany({where:{OR:[{category:{is:{slug:'sex-shop'}}},{contentClassification:{in:['ADULT_PRODUCT','SEXUALLY_EXPLICIT']}}]},include:{category:true,subcategory:true,images:{orderBy:[{order:'asc'},{id:'asc'}]},variations:{orderBy:[{order:'asc'},{id:'asc'}]}}});
 assert.equal(products.length,286,'Official adult catalogue changed; review scope');
 const before=path.join(privateDir,'commercial-286-before.json');if(!fs.existsSync(before)){protect(before);fs.writeFileSync(before,JSON.stringify({at:new Date().toISOString(),project:'sxohqngzypmxtmuulfoa',products},null,2));}
 const get=await reader(ctx);let last=0;const read=async route=>{const wait=360-(Date.now()-last);if(wait>0)await new Promise(r=>setTimeout(r,wait));last=Date.now();return get(route);};
 const report=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)): {at:new Date().toISOString(),project:'sxohqngzypmxtmuulfoa',source:'official-backend-Bling',records:[]};protect(file);
 const details=new Map(),cache=r=>{if(r?.id)details.set(String(r.id),r);};for(const r of report.records)cache(r.bling);
 for(const p of products){
   const previous=report.records.find(r=>r.id===p.id);if(previous&&Date.now()-Date.parse(previous.observedAt)<15*60*1000)continue;
   const errors=[];let d=null;
   try{
     if(p.blingId)d=details.get(p.blingId)||await read('/produtos/'+p.blingId);
     if(!d&&p.sku){const list=await read('/produtos?'+new URLSearchParams({limite:'100',pagina:'1',criterio:'5','codigos[]':p.sku}));const exact=list.filter(x=>x.codigo===p.sku);if(exact.length===1)d=await read('/produtos/'+exact[0].id);else errors.push(exact.length?'AMBIGUOUS_EXACT_SKU':'SKU_NOT_FOUND_IN_BLING');}
     if(d){cache(d);if(p.sku&&d.codigo!==p.sku)errors.push('SKU_BLING_ID_MISMATCH');}
     else if(!p.sku&&!p.blingId)errors.push('MISSING_SKU_AND_BLING_ID');
   }catch(e){errors.push(/^ERP HTTP (404|400)/.test(e.message)?'ERP_PRODUCT_NOT_FOUND':e.message.startsWith('ERP HTTP')?e.message:'ERP_READ_FAILED');}
   const record={id:p.id,sku:p.sku,blingId:p.blingId,observedAt:new Date().toISOString(),errors,bling:d,localFingerprint:hash({id:p.id,sku:p.sku,blingId:p.blingId,price:p.price,stock:p.stock,images:p.images,variations:p.variations,updatedAt:p.updatedAt})};
   const i=report.records.findIndex(r=>r.id===p.id);if(i>=0)report.records[i]=record;else report.records.push(record);fs.writeFileSync(file,JSON.stringify(report,null,2));
   if(report.records.length%25===0)console.log(JSON.stringify({checked:report.records.length,total:products.length}));
 }
 report.completedAt=new Date().toISOString();report.complete=report.records.length===products.length;fs.writeFileSync(file,JSON.stringify(report,null,2));
 const summary={at:report.completedAt,total:products.length,liveMatches:report.records.filter(r=>r.bling&&!r.errors.length).length,errors:report.records.filter(r=>r.errors.length).map(r=>({id:r.id,sku:r.sku,errors:r.errors})),localStockPositive:products.filter(p=>p.stock>0).length,erpStockPositive:report.records.filter(r=>r.bling?.estoque?.saldoVirtualTotal>0).length,erpActive:report.records.filter(r=>r.bling?.situacao==='A').length,formats:Object.fromEntries([...new Set(report.records.map(r=>r.bling?.formato??'NONE'))].map(f=>[f,report.records.filter(r=>(r.bling?.formato??'NONE')===f).length])),currentPolicies:Object.fromEntries([...new Set(products.map(p=>p.policyReviewStatus))].map(s=>[s,products.filter(p=>p.policyReviewStatus===s).length])),products:products.map(p=>({id:p.id,sku:p.sku,name:p.name,active:p.active,publicationStatus:p.publicationStatus,policyReviewStatus:p.policyReviewStatus,purchaseMode:p.purchaseMode,stock:p.stock,price:Number(p.price),descriptionLength:p.description.length,weight:p.weight,height:p.height,width:p.width,length:p.length,channels:p.distributionChannels,appStoreStatus:p.appStoreStatus,playStoreStatus:p.playStoreStatus,category:p.category.slug,subcategory:p.subcategory?.slug,images:p.images.length,variations:p.variations.length}))};
 fs.writeFileSync(path.join(out,'commercial-286-live-baseline.json'),JSON.stringify(summary,null,2));console.log(JSON.stringify({...summary,products:undefined}));
}finally{await db.$disconnect();}}
main().catch(e=>{console.error(JSON.stringify({error:e.name,code:e.code,message:e.name==='AssertionError'?e.message:'Official read stopped; credentials suppressed'}));process.exitCode=2;});
