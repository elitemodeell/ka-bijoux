// Input comes only from the connected KA Bling read tools. Signed image links
// are kept in this NTFS-protected local input, never a public report or source.
const fs=require('node:fs'),path=require('node:path');
const {protect}=require('./prepare-adult-commercial-review.cjs');
const root=path.resolve(__dirname,'../..'),target=path.join(root,'artifacts/adult-media/BLING_22_ORIGINALS_INPUT.json');
let input='';process.stdin.setEncoding('utf8');process.stdin.on('data',v=>input+=v);process.stdin.on('end',()=>{try{
 const batch=JSON.parse(input),proof=JSON.parse(fs.readFileSync(path.join(root,'artifacts/home-adult-shortcut/adult-commercial-erp-proof.json')));
 if(!Array.isArray(batch)||batch.length>8)throw Error('Invalid original-photo batch');
 for(const d of batch){if(!proof.products.some(p=>String(p.blingId)===String(d.id)&&p.sku===d.sku)||d.images.some(i=>{const u=new URL(i.url);return u.protocol!=='https:'||u.username||u.password||!['orgbling.s3.amazonaws.com','bling.com.br','www.bling.com.br'].includes(u.hostname)}))throw Error('Original product/image identity mismatch');}
 let prior={project:'sxohqngzypmxtmuulfoa',source:'authorized-connected-Bling-product-detail',products:[]};if(fs.existsSync(target))prior=JSON.parse(fs.readFileSync(target,'utf8'));
 const byId=new Map(prior.products.map(p=>[p.id,p]));for(const p of batch)byId.set(p.id,p);const result={...prior,at:new Date().toISOString(),products:[...byId.values()]};protect(target);fs.writeFileSync(target,JSON.stringify(result));console.log(JSON.stringify({protectedOriginalReferences:result.products.length,linksPrinted:false,publicMediaCreated:false}));
 }catch{console.error('Private Bling reference capture stopped');process.exitCode=2}});
