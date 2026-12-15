// Existing authorized OAuth reader. Read only; cover every image field and real
// variant, and search unlinked records without inferring identity from images.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {context}=require('./adult-commercial-context.cjs'),{reader}=require('./lib/adult-official-bling-reader.cjs'),{protect}=require('./lib/private-local-file.cjs');
const normal=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,'');
function photos(d){const media=d?.midia?.imagens??{};return [...(media.internas??[]),...(media.externas??[]),...(media.imagensURL??[]),d?.imagemURL].map(x=>typeof x==='string'?x:x?.link??x?.url).filter(x=>/^https:\/\//.test(x??''));}
async function main(){const ctx=context(),{root,out}=ctx,privateFile=path.join(root,'artifacts/adult-media/ADULT_PENDING_ERP_RECHECK_PRIVATE.json'),safeFile=path.join(out,'adult-pending-erp-recheck.json');
 const inv=JSON.parse(fs.readFileSync(path.join(out,'adult-image-source-inventory.json'))),qa=JSON.parse(fs.readFileSync(path.join(out,'adult-image-correction-manifest.json')));
 const held=new Set(qa.products.filter(a=>a.visualQA.startsWith('HOLD_')).map(a=>a.sku)),todo=inv.products.filter(p=>p.status==='BLOCKED'||held.has(p.sku));
 const report={at:new Date().toISOString(),project:inv.project,readOnly:true,products:[]},privateReport={...report,products:[]};protect(privateFile);
 try{const read=await reader(ctx);const save=()=>{fs.writeFileSync(privateFile,JSON.stringify(privateReport));fs.writeFileSync(safeFile,JSON.stringify(report,null,2));};
 const all=JSON.parse(fs.readFileSync(path.join(root,'backend/data/catalog-original-bling-complete-20261203.json'))).products;
 for(const p of todo){const row={productId:p.productId,sku:p.sku,name:p.name,attempts:[],status:'SOURCE_NOT_CONFIRMED',images:0,variants:[]},raw={productId:p.productId,sku:p.sku,queries:[],details:[]};
 try{
  let matches=[];if(p.sku){const q=new URLSearchParams({pagina:'1',limite:'100'});q.append('codigos[]',p.sku);const list=await read('/produtos?'+q);matches=list.filter(x=>String(x.codigo)===p.sku);raw.queries.push({kind:'EXACT_SKU',list});row.attempts.push({kind:'EXACT_SKU',matches:matches.length});}
  else{const exactName=new URLSearchParams({pagina:'1',limite:'100',nome:p.name});const list=await read('/produtos?'+exactName);raw.queries.push({kind:'NAME',list});matches=list.filter(x=>normal(x.nome)===normal(p.name));row.attempts.push({kind:'NORMALIZED_NAME',returned:list.length,exactMatches:matches.length});
   if(matches.length!==1){const tokens=p.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/[^A-Za-z0-9]+/).filter(t=>t.length>=5&&!/^(sexy|capsule|capsulas|unidades|intimo|corporal|completo|lubrificantes)$/i.test(t));const term=tokens[0]??p.name;const broad=await read('/produtos?'+new URLSearchParams({pagina:'1',limite:'100',nome:term}));raw.queries.push({kind:'BROAD_NAME',term,list:broad});row.attempts.push({kind:'BROAD_NAME',term,returned:broad.length});
    const historical=all.filter(x=>normal(x.nome)===normal(p.name));for(const x of historical)if(!broad.some(b=>String(b.id)===String(x.id)))broad.push(x);row.candidates=broad.slice(0,30).map(x=>({blingId:String(x.id),sku:x.codigo??null,name:x.nome,alreadyInCatalog:inv.products.some(i=>i.sku&&i.sku===x.codigo)}));
    const broadExact=broad.filter(x=>normal(x.nome)===normal(p.name));if(broadExact.length===1)matches=broadExact;
   }
  }
  if(matches.length===1){const d=await read('/produtos/'+matches[0].id);assert.equal(String(d.id),String(matches[0].id));if(p.sku)assert.equal(d.codigo,p.sku);if(p.blingId)assert.equal(String(d.id),p.blingId);raw.details.push(d);const urls=[...new Set([...photos(d),...photos(matches[0])])];row.blingId=String(d.id);row.erpSku=d.codigo;row.erpName=d.nome;row.images=urls.length;row.imageFields={internal:d.midia?.imagens?.internas?.length??0,external:d.midia?.imagens?.externas?.length??0,url:d.midia?.imagens?.imagensURL?.length??0,list:photos(matches[0]).length};row.status=urls.length?'EXACT_IDENTITY_PHOTO_FOUND':'EXACT_IDENTITY_NO_PHOTO';row.duplicateCatalogId=inv.products.find(x=>x.productId!==p.productId&&x.sku===d.codigo)?.productId??null;
   if(Array.isArray(d.variacoes))for(const child of d.variacoes){await new Promise(r=>setTimeout(r,400));const v=await read('/produtos/'+child.id);assert.equal(String(v.variacao?.produtoPai?.id),String(d.id));raw.details.push(v);row.variants.push({sku:v.codigo,blingId:String(v.id),name:v.nome,images:photos(v).length});}
  }else row.status=matches.length?'AMBIGUOUS_IDENTITY':p.sku?'SKU_NOT_FOUND':'NO_EXACT_IDENTITY';
 }catch(e){row.status='ERP_CHECK_FAILED';row.error=/^ERP HTTP \d+$/.test(e.message)?e.message:e.name;}
 report.products.push(row);privateReport.products.push(raw);save();if(report.products.length%5===0)console.log(JSON.stringify({checked:report.products.length,total:todo.length,photoFound:report.products.filter(r=>r.status==='EXACT_IDENTITY_PHOTO_FOUND').length}));await new Promise(r=>setTimeout(r,500));
 }
 report.completedAt=new Date().toISOString();save();console.log(JSON.stringify({checked:report.products.length,photosFound:report.products.filter(r=>r.images>0).length,failed:report.products.filter(r=>r.status==='ERP_CHECK_FAILED').length,variants:report.products.flatMap(r=>r.variants).length}));
 }finally{await ctx.db.$disconnect()}
}
if(require.main===module)main().catch(e=>{console.error('Pending ERP recheck stopped: '+e.name);process.exitCode=2});
module.exports={photos};
