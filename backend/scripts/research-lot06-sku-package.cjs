// Reuse the existing official OAuth, ERP source cache, private ACL and visual
// comparison pipeline. New package entries do not authorize catalogue writes.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),sharp=require('sharp'),assert=require('node:assert/strict');
const {context}=require('./adult-commercial-context.cjs'),{reader}=require('./lib/adult-official-bling-reader.cjs'),{protect,protectBatch}=require('./lib/private-local-file.cjs');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const normalized=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,'');
async function main(){const c=context(),{root,out,db}=c,dir=path.join(root,'artifacts/adult-media');try{
 const inventory=JSON.parse(fs.readFileSync(path.join(out,'lot06-sku-package-inventory.json'))),cache=path.join(dir,'LOT06_CURRENT_BLING_PRIVATE.json'),raw=JSON.parse(fs.readFileSync(cache)),read=await reader(c);
 const category=JSON.parse(fs.readFileSync(path.join(dir,'LOT06_BLING_CATEGORY_PRIVATE.json'))).products;
 const missing=[];
 for(const p of inventory.files){if(raw.products.some(x=>x.sku===p.sku))continue;
  const cached=category.filter(x=>x.codigo===p.sku),rows=cached.length===1?cached:await read('/produtos?codigos[]='+p.sku);
  if(rows.length!==1){missing.push({sku:p.sku,status:rows.length?'AMBIGUOUS_ERP_IDENTITY':'SKU_NOT_IN_CURRENT_ERP'});continue;}
  await new Promise(r=>setTimeout(r,400));const d=await read('/produtos/'+rows[0].id);assert.equal(d.codigo,p.sku);
  raw.products.push({sku:p.sku,data:d});fs.writeFileSync(cache,JSON.stringify(raw));console.log(JSON.stringify({exactSkuRead:p.sku}));await new Promise(r=>setTimeout(r,400));
 }
 const previous=JSON.parse(fs.readFileSync(path.join(out,'lot06-source-research.json'))).files;
 const all=await db.product.findMany({where:{categoryId:'cat-sex-shop'},include:{images:{orderBy:{order:'asc'}},variations:true}}),plans=[];
 for(const p of inventory.files){
  const d=raw.products.find(x=>x.sku===p.sku)?.data;
  if(!d||p.classification==='ALREADY_IMPORTED_EXACT')continue;
  const matches=all.filter(x=>x.sku===p.sku||x.blingId===String(d.id)),orphans=all.filter(x=>!x.sku&&!x.blingId&&normalized(x.name)===normalized(d.nome));
  let original=null,sourceHash=null;
  const saved=previous.find(x=>x.sku===p.sku&&x.blingId===String(d.id)&&x.original&&fs.existsSync(path.join(root,x.original)));
  if(saved){original=saved.original;sourceHash=saved.originalSourceSha256;}
  else for(const link of (d.midia?.imagens?.internas??[]).slice(0,1)){
   const u=new URL(link.link);assert(u.protocol==='https:'&&u.hostname==='orgbling.s3.amazonaws.com');
   const response=await fetch(u,{redirect:'error',signal:AbortSignal.timeout(25000)});if(!response.ok)continue;
   const bytes=Buffer.from(await response.arrayBuffer());assert(bytes.length<8*1024*1024);sourceHash=hash(bytes);
   const file=path.join(dir,`lot06-source-${p.sku}-${sourceHash.slice(0,12)}.png`);if(!fs.existsSync(file)){protect(file);await sharp(bytes).png().toFile(file);}original=path.relative(root,file);
  }
  const variants=await db.productVariation.findMany({where:{sku:p.sku},select:{id:true,productId:true,sku:true,name:true,value:true}});
  plans.push({...p,filename:p.zipEntry,campaignPath:p.campaignPath,original,originalSourceSha256:sourceHash,erpName:d.nome,blingId:String(d.id),price:d.preco,stock:d.estoque?.saldoVirtualTotal,format:d.formato,erpVariation:d.variacao??null,brand:d.marca??null,ean:d.gtin??null,dbMatches:matches.map(x=>({id:x.id,sku:x.sku,name:x.name,variations:x.variations.map(v=>({id:v.id,sku:v.sku,name:v.name,value:v.value}))})),exactOrphanNameMatches:orphans.map(x=>({id:x.id,name:x.name})),existingVariantMatches:variants,visualDecision:'PENDING_SOURCE_COMPARISON'});
 }
 const sheets=Array.from({length:Math.ceil(plans.length/8)},(_,i)=>path.join(dir,`lot06-package-comparison-${i+1}.png`));protectBatch(sheets);
 for(let start=0;start<plans.length;start+=8){const group=plans.slice(start,start+8),layers=[];
  for(let i=0;i<group.length;i++){const p=group[i],x=(i%2)*800,y=Math.floor(i/2)*310;
   for(const [col,file]of [[0,p.original&&path.join(root,p.original)],[1,p.campaignPath]])if(file)layers.push({input:await sharp(file,{limitInputPixels:25000000}).resize(390,275,{fit:'contain',background:'#fff'}).png().toBuffer(),left:x+col*400,top:y+30});
   const label=`${p.number} | ${p.sku} | ${p.erpName}`.replaceAll('&','&amp;').replaceAll('<','&lt;');layers.push({input:Buffer.from(`<svg width="800" height="30"><rect width="800" height="30" fill="#f8e6ee"/><text x="8" y="20" font-family="Arial" font-size="12">${label}</text></svg>`),left:x,top:y});
  }await sharp({create:{width:1600,height:Math.ceil(group.length/2)*310,channels:3,background:'#fff'}}).composite(layers).png().toFile(sheets[start/8]);
 }
 const result={at:new Date().toISOString(),project:'sxohqngzypmxtmuulfoa',readOnly:true,packageSha256:inventory.archiveSha256,allPackageSkus:137,alreadyImportedExact:98,missing,files:plans,sheets:sheets.map(x=>path.relative(root,x))};
 fs.writeFileSync(path.join(out,'lot06-sku-package-source-research.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({comparisons:plans.length,sourcePhotos:plans.filter(x=>x.original).length,missing,comparisonSheets:sheets.length}));
}finally{await db.$disconnect()}}
main().catch(e=>{console.error(JSON.stringify({error:e.name,message:e.message?.startsWith('ERP HTTP')?e.message:'Package research stopped; private payload omitted'}));process.exitCode=2});
