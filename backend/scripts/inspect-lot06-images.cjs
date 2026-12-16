const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp'),assert=require('node:assert/strict');
const {protectBatch}=require('./lib/private-local-file.cjs');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'artifacts/adult-media');
async function main(){const data=JSON.parse(fs.readFileSync(path.join(root,'artifacts/home-adult-shortcut/lot06-image-inventory.json'))),files=data.files;
 const outputs=Array.from({length:Math.ceil(files.length/24)},(_,i)=>path.join(out,`lot06-contact-${i+1}.png`));protectBatch(outputs);
 for(let start=0;start<files.length;start+=24){const group=files.slice(start,start+24),layers=[];
  for(let i=0;i<group.length;i++){const row=group[i],file=path.resolve(data.root,row.file);assert(file.startsWith(data.root.replaceAll('\\','/')+'/')||file.toLowerCase().startsWith(path.resolve(data.root).toLowerCase()+path.sep));
   const pic=await sharp(file).resize(410,320,{fit:'contain',background:'#fff'}).png().toBuffer();const x=(i%4)*420,y=Math.floor(i/4)*355;
   layers.push({input:pic,left:x,top:y+30});
   const label=`${start+i+1}: ${row.file.slice(0,43)}`.replaceAll('&','&amp;').replaceAll('<','&lt;');
   layers.push({input:Buffer.from(`<svg width="420" height="30"><rect width="420" height="30" fill="#f9e7ef"/><text x="5" y="20" font-family="Arial" font-size="12">${label}</text></svg>`),left:x,top:y});
  }
  await sharp({create:{width:1680,height:Math.ceil(group.length/4)*355,channels:3,background:'#fff'}}).composite(layers).png().toFile(outputs[start/24]);
 }
 console.log(JSON.stringify({files:files.length,privateContactSheets:outputs.length,originalFilesChanged:false}));
}
main().catch(e=>{console.log(e.name);process.exitCode=2});
