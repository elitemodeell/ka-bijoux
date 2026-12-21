const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),tar=require('tar');
const root=path.resolve(__dirname,'../..'),dir=path.join(root,'artifacts/adult-media');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
async function hashes(file){const found=new Map();await tar.list({file,onReadEntry:e=>{if(e.type!=='File')return;const chunks=[];e.on('data',x=>chunks.push(x));e.on('end',()=>found.set(e.path.replace(/^project\//,''),sha(Buffer.concat(chunks))))}});return found}
async function main(){const names=['authorized-android-1.1.4-19-ebaae91241c916af.tar.gz','authorized-android-1.1.4-19-6ee9570477e0d847.tar.gz','authorized-android-1.1.4-20-ac13237ae939cbc8.tar.gz','authorized-ios-1.1.5-62-f30b246d1ba3251c.tar.gz'];const archives=await Promise.all(names.map(n=>hashes(path.join(dir,n))));const base=archives[2];for(let i=0;i<names.length;i++){const diff=[...new Set([...base.keys(),...archives[i].keys()])].filter(k=>base.get(k)!==archives[i].get(k));console.log(JSON.stringify({archive:names[i],files:archives[i].size,diffFromAndroid20:diff}));}
 const current=[];for(const [name,digest]of base){const file=path.join(root,name);if(!fs.existsSync(file)||sha(fs.readFileSync(file))!==digest)current.push(name)}console.log(JSON.stringify({currentChangedFromBuild20:current}));}
main().catch(e=>{console.error(e.stack);process.exitCode=2});
