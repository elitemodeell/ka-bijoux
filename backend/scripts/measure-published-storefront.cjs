// Real HTTP observations from this workstation. Not iPhone Wi-Fi/cellular or
// native render measurements. Discards bytes and records no private catalogue.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function main(){
 const root=path.resolve(__dirname,'../..'),out=path.join(root,'artifacts/home-adult-shortcut');
 const deployment=JSON.parse(fs.readFileSync(path.join(out,'storefront-production-promotion.json')));
 assert(deployment.published&&deployment.project==='prj_WZUX6Kg54AnzPuwBHdWzoKyqaDKG');
 const routes=['/api/app-store/home?phase=initial','/api/app-store/home?phase=catalogue','/api/app-store/products?pageSize=8','/api/app-store/presentation'];
 const samples=[];
 for(let run=0;run<2;run++)for(const route of routes){
  const start=performance.now(),r=await fetch('https://kabijoux.com.br'+route,{redirect:'error',cache:'no-store',headers:{'x-ka-platform':'IOS','x-ka-app-version':'1.1.4','x-ka-home-editorial-order':'v2'},signal:AbortSignal.timeout(30000)}),b=await r.arrayBuffer();
  assert.equal(r.status,200);const body=JSON.parse(Buffer.from(b));
  const products=body.data?.products??body.data?.sections?.flatMap(s=>s.products??[])??[];
  assert(products.every(p=>p.category?.slug!=='sex-shop'&&p.contentClassification!=='ADULT_PRODUCT'));
  const item={run,route,status:r.status,ms:Math.round(performance.now()-start),bytes:b.byteLength,products:products.length,timing:r.headers.get('server-timing')};samples.push(item);console.log(JSON.stringify(item));
 }
 const result={at:new Date().toISOString(),deployment:deployment.deployment,client:'Windows workstation; network unclassified; not iPhone Wi-Fi/mobile',coldDefinition:'First observed request; actual cache hit/miss recorded by Server-Timing, not a forced server restart',physicalIPhoneTested:false,samples};
 fs.writeFileSync(path.join(out,'storefront-performance-after.json'),JSON.stringify(result,null,2));
}
main().catch(e=>{console.error(e.name+': '+e.message);process.exitCode=2});
