// Read the existing official source archive in memory. No checkout or project copy.
const zlib = require('node:zlib');
const dataFiles = new Set(['adult-media-manifest.json','product-content-overrides.json','catalog-photo-quarantine.json','catalog-photo-link-quarantine.json','produtos-bling.json','mapeamento-imagens-produtos.json','bling-image-files.json','staging-catalog.json','linked-catalog-options.json','verified-bling-case-release.json']);
function runtime(name) {
  if (/(^|\/)(node_modules|\.git|\.next[^/]*|artifacts|tmp)(\/|$)/.test(name) || /(^|\/)\.env/.test(name) || /\.(p8|p12|pem|key|mobileprovision|log|tsbuildinfo)$/i.test(name)) return false;
  return /^(backend\/(app|components|lib|types|public)\/|shared\/(src\/|[^/]+\.(cjs|json)$))/.test(name)
    || /^backend\/prisma\/schema\.prisma$/.test(name)
    || /^backend\/prisma\/staging\/bootstrap-manifest\.json$/.test(name)
    || /^backend\/scripts\/check-homologation\.cjs$/.test(name)
    || /^backend\/data\/catalog-lot-004\/publication-record(?:-initial-30)?\.json$/.test(name)
    || (name.startsWith('backend/data/') && dataFiles.has(name.slice(13)))
    || /^(?:backend\/)?(?:package(?:-lock)?\.json|vercel\.json|next\.config\.mjs|next-env\.d\.ts|middleware\.ts|postcss\.config\.js|tailwind\.config\.ts|tsconfig(?:\.build)?\.json)$/.test(name);
}
async function readProductionRuntime(remote, onProgress = () => {}, selection = null) {
  const id = remote.alias.deploymentId, tree = await remote.get(`/v6/deployments/${id}/files`);
  const parts = tree.find(x => x.name === 'src')?.children?.find(x => x.name === '.vercel')?.children;
  if (!parts?.length || parts.some(x=>!/^source\.tgz\.part\d+$/.test(x.name))) throw Error('Official archive unavailable');
  parts.sort((a,b)=>Number(a.name.match(/\d+$/)[0])-Number(b.name.match(/\d+$/)[0]));
  const files = new Map(), unzip = zlib.createGunzip();
  let pending=Buffer.alloc(0), entry=null, padding=0, ended=false, nextLong=null, pax=null, failure;
  const str = bytes => bytes.toString('utf8').replace(/\0.*$/s,'');
  unzip.on('error',e=>{failure=e;});
  unzip.on('data',chunk=>{
    pending=Buffer.concat([pending,chunk]);
    while(pending.length&&!ended){
      if(entry){
        const n=Math.min(pending.length,entry.remaining);
        if(entry.keep||entry.special)entry.chunks.push(Buffer.from(pending.subarray(0,n)));
        pending=pending.subarray(n);entry.remaining-=n;if(entry.remaining)break;
        if(entry.special){const text=str(Buffer.concat(entry.chunks));if(entry.type==='L')nextLong=text;else pax=text.match(/\d+ path=([^\n]+)/)?.[1]||null;}
        else if(entry.keep){if(files.has(entry.name))throw Error('Duplicate source entry');files.set(entry.name,Buffer.concat(entry.chunks));}
        entry=null;
      }
      if(padding){const n=Math.min(padding,pending.length);padding-=n;pending=pending.subarray(n);if(padding)break;}
      if(pending.length<512)break;
      const h=pending.subarray(0,512);pending=pending.subarray(512);
      if(h.every(v=>v===0)){ended=true;break;}
      const prefix=str(h.subarray(345,500)), raw=(prefix?prefix+'/':'')+str(h.subarray(0,100)),type=String.fromCharCode(h[156]);
      const size=parseInt(str(h.subarray(124,136)).trim()||'0',8),special=type==='x'||type==='L';
      if(!Number.isSafeInteger(size)||size<0)throw Error('Unsupported tar size');
      const name=(special?raw:pax||nextLong||raw).replace(/^\.\//,'');
      if(name.split('/').includes('..')||name.startsWith('/')||name.includes('\\'))throw Error('Unsafe source path');
      if(!special){pax=null;nextLong=null;}
      entry={name,type,special,remaining:size,chunks:[],keep:!special&&(type==='0'||type==='\0')&&runtime(name)&&(!selection||selection.has(name))};
      padding=(512-size%512)%512;
    }
  });
  for(let index=0;index<parts.length;index++){
    let response;
    for(let retry=0;retry<3;retry++) { try { response=await remote.get(`/v8/deployments/${id}/files/${parts[index].uid}`,90000);break; } catch(error) {if(retry===2)throw error;onProgress({part:index+1,retry:retry+1});} }
    if(typeof response.data!=='string')throw Error('Source part unavailable');
    const bytes=Buffer.from(response.data,'base64');response.data='';
    await new Promise((resolve,reject)=>unzip.write(bytes,e=>e?reject(e):resolve()));
    if(failure)throw failure;onProgress({part:index+1,parts:parts.length,files:files.size});
    if(selection&&[...selection].every(name=>files.has(name))){unzip.destroy();return files;}
  }
  await new Promise((resolve,reject)=>{unzip.once('end',resolve);unzip.once('error',reject);unzip.end();});
  if(!ended||failure)throw Error('Source archive incomplete');
  return files;
}
module.exports={readProductionRuntime,runtime};
