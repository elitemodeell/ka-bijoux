// Existing KA OAuth, read-only ERP; exact SKU identity required. No ERP/database writes.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {context}=require('./adult-commercial-context.cjs'),{requireConfig}=require('./lib/bling-oauth-client.cjs'),{protect}=require('./lib/private-local-file.cjs');
async function main(){const {root,out,env,db}=context();try{
 const scope=JSON.parse(fs.readFileSync(path.join(out,'adult-storefront-audit.json'))).products;
 const config=requireConfig(),key=JSON.parse(fs.readFileSync(path.join(root,'backend/.secrets/bling-runtime-key.json')));assert.equal(key.project,'sxohqngzypmxtmuulfoa');
 const filename=path.join(root,'backend/lib/bling-oauth.ts'),mod=new Module(filename);mod.filename=filename;mod.paths=Module._nodeModulePaths(path.dirname(filename));const original=mod.require.bind(mod);mod.require=k=>k==='./prisma'?{prisma:db}:original(k);mod._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,filename);
 const runtime={BLING_CLIENT_ID:config.clientId,BLING_CLIENT_SECRET:config.clientSecret,BLING_TOKEN_ENCRYPTION_KEY:key.key,DATABASE_URL:env.DATABASE_URL};
 const token=await mod.exports.getBlingAccessToken(runtime);
 async function read(route){for(let attempt=0;attempt<4;attempt++){const r=await fetch('https://api.bling.com.br/Api/v3'+route,{headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(25000)});if(r.status===429){await new Promise(resolve=>setTimeout(resolve,1200*(attempt+1)));continue}if(!r.ok)throw Error('ERP HTTP '+r.status);return (await r.json()).data;}throw Error('ERP rate limit');}
 const rows=[],details=[];
 for(let index=0;index<scope.length;index++){
  const p=scope[index],row={productId:p.id,sku:p.sku,name:p.name,priorBlingId:p.blingId,status:'BLOCKED',reasons:[]};
  if(!p.sku){row.reasons.push('NO_SKU_EXACT_ERP_MATCH_UNPROVEN');rows.push(row);continue}
  try{const q=new URLSearchParams({pagina:'1',limite:'100'});q.append('codigos[]',p.sku);const candidates=await read('/produtos?'+q),matches=candidates.filter(d=>String(d.codigo)===p.sku);
   if(matches.length!==1){row.reasons.push(matches.length?'AMBIGUOUS_ERP_SKU':'SKU_NOT_FOUND_IN_ERP');rows.push(row);continue}
   const d=await read('/produtos/'+matches[0].id);assert.equal(String(d.codigo),p.sku);if(p.blingId)assert.equal(String(d.id),p.blingId);
   const imgs=d.midia?.imagens?.internas??[];const urls=imgs.map(i=>i.link??i.url).filter(Boolean);
   Object.assign(row,{blingId:String(d.id),erpName:d.nome,erpActive:d.situacao==='A',format:d.formato,stock:d.estoque?.saldoVirtualTotal??null,price:d.preco,originalPhotos:urls.length,variations:Array.isArray(d.variacoes)?d.variacoes.length:0,dimensions:d.dimensoes??null,unit:d.unidade??null});
   if(!urls.length)row.reasons.push('ERP_ORIGINAL_PHOTO_MISSING');if(d.formato!=='S')row.reasons.push('VARIANTS_REQUIRE_CHILD_REFERENCES');if(d.situacao!=='A')row.reasons.push('ERP_INACTIVE');
   row.status=row.reasons.length?'BLOCKED':'REFERENCE_AVAILABLE';details.push({productId:p.id,sku:p.sku,data:d});
  }catch(e){row.reasons.push(/^ERP HTTP \d+$/.test(e.message)?e.message:'ERP_IDENTITY_OR_ACCESS_CHECK_FAILED')}
  rows.push(row);if(index%10===0)console.log(JSON.stringify({checked:rows.length,total:scope.length,withReference:rows.filter(r=>r.status==='REFERENCE_AVAILABLE').length}));
  await new Promise(resolve=>setTimeout(resolve,700));
 }
 const privateFile=path.join(root,'artifacts/adult-media/ADULT_ERP_IMAGE_SOURCES_PRIVATE.json');protect(privateFile);fs.writeFileSync(privateFile,JSON.stringify({at:new Date().toISOString(),project:key.project,details}));
 const report={at:new Date().toISOString(),project:key.project,readOnlyERP:true,databaseWrites:0,products:rows,total:rows.length,referenceAvailable:rows.filter(r=>r.status==='REFERENCE_AVAILABLE').length,blocked:rows.filter(r=>r.status==='BLOCKED').length};fs.writeFileSync(path.join(out,'adult-image-source-inventory.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,referenceAvailable:report.referenceAvailable,blocked:report.blocked}));
}finally{await db.$disconnect()}}
main().catch(e=>{console.error('KA reference inventory stopped: '+e.name);process.exitCode=2});
