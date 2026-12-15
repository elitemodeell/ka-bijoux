// Compare the current authorized ERP photo bytes with existing exact-SKU
// originals in memory. No asset replacement, upload or catalogue writes.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'artifacts/home-adult-shortcut');
async function main(){
 const raw=JSON.parse(fs.readFileSync(path.join(root,'artifacts/adult-media/IOS_22_CURRENT_BLING_PRIVATE.json'))),review=JSON.parse(fs.readFileSync(path.join(out,'ios-22-original-review.json'))),results=[];
 for(const p of review.products){
  const source=raw.products.find(x=>x.sku===p.sku);assert.equal(source.data.codigo,p.sku);
  const links=source.data.midia?.imagens?.internas??[];const hashes=[];let status='NO_CURRENT_ORIGINAL';
  for(const entry of links){try{
   const url=new URL(entry.link);assert(url.protocol==='https:'&&url.hostname==='orgbling.s3.amazonaws.com');
   const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(20000)});if(!response.ok){status='SOURCE_HTTP_'+response.status;continue;}
   const size=Number(response.headers.get('content-length'));assert(size>0&&size<=8*1024*1024);
   const bytes=Buffer.from(await response.arrayBuffer());assert(bytes.length<=8*1024*1024);
   hashes.push(crypto.createHash('sha256').update(bytes).digest('hex'));status='COMPARED';
  }catch(e){status='SOURCE_UNAVAILABLE';}}
  results.push({sku:p.sku,blingId:p.blingId,currentPhotos:links.length,downloaded:hashes.length,originalSha256:p.originalHash,matchesCurrentErpPhoto:hashes.includes(p.originalHash),status});
 }
 const report={at:new Date().toISOString(),readOnly:true,source:'Existing official KA Bling OAuth / current product detail / exact photo bytes',products:results,matched:results.filter(x=>x.matchesCurrentErpPhoto).length,assetsReplaced:0,approvalsChanged:0};
 fs.writeFileSync(path.join(out,'ios-22-source-byte-validation.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({reviewed:results.length,matched:report.matched,assetsReplaced:0}));
}
main().catch(e=>{console.error('Source verification stopped: '+e.name);process.exitCode=2});
