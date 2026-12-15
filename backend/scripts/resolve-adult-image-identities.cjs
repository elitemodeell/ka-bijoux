// Search missing SKU records by exact normalized ERP name; never guess identity.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {context}=require('./adult-commercial-context.cjs'),{reader}=require('./lib/adult-official-bling-reader.cjs'),{protect}=require('./lib/private-local-file.cjs');
const normalize=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
async function main(){const ctx=context();try{const {root,out}=ctx,read=await reader(ctx),inventory=JSON.parse(fs.readFileSync(path.join(out,'adult-image-source-inventory.json'))),privateFile=path.join(root,'artifacts/adult-media/ADULT_ERP_IMAGE_SOURCES_PRIVATE.json'),sources=JSON.parse(fs.readFileSync(privateFile)),rows=[];
 for(const p of inventory.products.filter(p=>!p.sku)){const q=new URLSearchParams({pagina:'1',limite:'100',nome:p.name});const candidates=await read('/produtos?'+q),exact=candidates.filter(d=>normalize(d.nome)===normalize(p.name));const r={productId:p.productId,name:p.name,exactMatches:exact.length,status:'NO_EXACT_NAME_MATCH'};
  if(exact.length===1){const d=await read('/produtos/'+exact[0].id);assert.equal(normalize(d.nome),normalize(p.name));const duplicate=inventory.products.find(x=>x.sku===d.codigo&&x.productId!==p.productId);Object.assign(r,{blingId:String(d.id),sku:d.codigo,erpName:d.nome,duplicateProductId:duplicate?.productId??null,photos:d.midia?.imagens?.internas?.length??0,format:d.formato});r.status=duplicate?'EXISTING_SKU_ALREADY_HAS_ANOTHER_CATALOG_RECORD':r.photos?'EXACT_IDENTITY_WITH_REFERENCE':'EXACT_IDENTITY_WITHOUT_REFERENCE';sources.details.push({productId:p.productId,proposedSku:d.codigo,identityMethod:'EXACT_NORMALIZED_NAME',data:d});}
  rows.push(r);await new Promise(resolve=>setTimeout(resolve,800));
 }
 protect(privateFile);fs.writeFileSync(privateFile,JSON.stringify(sources));fs.writeFileSync(path.join(out,'adult-image-missing-sku-resolution.json'),JSON.stringify({at:new Date().toISOString(),readOnly:true,rows},null,2));console.log(JSON.stringify({checked:rows.length,identified:rows.filter(r=>r.exactMatches===1).length,withNewUniqueReference:rows.filter(r=>r.status==='EXACT_IDENTITY_WITH_REFERENCE').length}));
}finally{await ctx.db.$disconnect()}}
main().catch(e=>{console.error('Exact-name identity search stopped: '+e.name);process.exitCode=2});
