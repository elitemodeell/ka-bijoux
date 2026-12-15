// Fetch only signed originals from the already verified exact-SKU ERP details.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),sharp=require('sharp'),assert=require('node:assert/strict');
const {protect}=require('./lib/private-local-file.cjs');const root=path.resolve(__dirname,'../..'),dir=path.join(root,'artifacts/adult-media'),out=path.join(root,'artifacts/home-adult-shortcut');
async function main(){const data=JSON.parse(fs.readFileSync(path.join(dir,'ADULT_ERP_IMAGE_SOURCES_PRIVATE.json'))),inventory=JSON.parse(fs.readFileSync(path.join(out,'adult-image-source-inventory.json')));assert.equal(data.project,'sxohqngzypmxtmuulfoa');
 const existing=JSON.parse(fs.readFileSync(path.join(out,'adult-image-original-files.json'))),rows=[...existing.extracted];
 for(const p of inventory.products.filter(p=>p.status==='REFERENCE_AVAILABLE')){
  const detail=data.details.find(d=>d.sku===p.sku&&String(d.data.id)===p.blingId);assert(detail);const image=detail.data.midia.imagens.internas[0],url=new URL(image.link??image.url);assert.equal(url.protocol,'https:');assert.equal(url.hostname,'orgbling.s3.amazonaws.com');
  const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(20000)});assert(r.ok);const bytes=Buffer.from(await r.arrayBuffer());assert(bytes.length<10000000);const m=await sharp(bytes,{limitInputPixels:25000000}).metadata();assert(['png','jpeg','webp'].includes(m.format));const sha256=crypto.createHash('sha256').update(bytes).digest('hex'),prior=rows.find(d=>d.sku===p.sku);
  if(prior){assert.equal(prior.sha256,sha256,'Original changed since last review');continue}
  const file=path.join(dir,`original-${p.sku}.${m.format==='jpeg'?'jpg':m.format}`);protect(file);fs.writeFileSync(file,bytes);rows.push({sku:p.sku,file,sha256,width:m.width,height:m.height});
  fs.writeFileSync(path.join(out,'adult-image-original-files.json'),JSON.stringify({at:new Date().toISOString(),byteIdentical:true,extracted:rows},null,2));
  if(rows.length%10===0)console.log(JSON.stringify({downloaded:rows.length}));
 }
 console.log(JSON.stringify({originals:rows.length,private:true,publicMediaCreated:false}));}
main().catch(e=>{console.error('Original retrieval stopped: '+e.name);process.exitCode=2});
