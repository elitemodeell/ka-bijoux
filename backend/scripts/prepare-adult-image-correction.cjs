// Extract original reference bytes only; never alter originals or publish media.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {protect}=require('./lib/private-local-file.cjs');
const root=path.resolve(__dirname,'../..'),dir=path.join(root,'artifacts/adult-media');
const html=fs.readFileSync(path.join(dir,'COMPARATIVO_BLING_KA_22_PRODUTOS.html'),'utf8');
const proof=JSON.parse(fs.readFileSync(path.join(root,'artifacts/home-adult-shortcut/adult-bling-original-comparison.json')));
const extracted=[];
for(const match of html.matchAll(/<article data-sku="(\d+)">([\s\S]*?)<\/article>/g)){
 const [,sku,body]=match,images=[...body.matchAll(/<img src="data:image\/(png|jpeg|webp|avif);base64,([A-Za-z0-9+/=]+)"/g)];
 assert.equal(images.length,2);const row=proof.products.find(p=>p.sku===sku);assert(row);
 const bytes=Buffer.from(images[0][2],'base64'),hash=crypto.createHash('sha256').update(bytes).digest('hex');
 assert.equal(hash,row.originalSha256);const file=path.join(dir,`original-${sku}.${images[0][1]==='jpeg'?'jpg':images[0][1]}`);
 protect(file);fs.writeFileSync(file,bytes);extracted.push({sku,file,sha256:hash});
}
assert.equal(extracted.length,22);
fs.writeFileSync(path.join(root,'artifacts/home-adult-shortcut/adult-image-original-files.json'),JSON.stringify({at:new Date().toISOString(),byteIdentical:true,extracted},null,2));
console.log(JSON.stringify({extracted:extracted.length,byteIdentical:true,publicMediaCreated:false}));
