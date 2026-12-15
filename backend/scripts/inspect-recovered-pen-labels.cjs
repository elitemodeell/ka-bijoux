// Native photographic detail only; no OCR inference or reconstructed characters.
const path=require('node:path'),sharp=require('sharp'),{protectBatch}=require('./lib/private-local-file.cjs');
const root=path.resolve(__dirname,'../..'),dir=path.join(root,'artifacts/adult-media');
async function main(){for(const [sku,crop]of [['3104000004867',{left:100,top:715,width:330,height:180}],['3104000004868',{left:280,top:690,width:300,height:130}],['3104000004871',{left:220,top:790,width:460,height:150}]]){const file=path.join(dir,`pen-label-evidence-${sku}.png`);protectBatch([file]);await sharp(path.join(dir,`recovered-original-${sku}.jpg`)).extract(crop).png().toFile(file);console.log(sku);}}
main().then(async()=>{const file=path.join(dir,'pen-label-evidence-upright.png');protectBatch([file]);await sharp(path.join(dir,'pen-label-evidence-3104000004867.png')).rotate(180).resize({width:1320,kernel:'nearest'}).png().toFile(file)}).catch(e=>{console.error(e.name);process.exitCode=2});
