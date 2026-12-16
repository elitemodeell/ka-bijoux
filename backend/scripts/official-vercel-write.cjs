// Existing KA Bijoux team/project only. Never returns credentials or raw errors.
const fs=require('node:fs'),path=require('node:path');
const {PROJECT,TEAM}=require('./current-vercel-readonly.cjs');
function officialVercelWriter(){
  const location=[process.env.LOCALAPPDATA,process.env.APPDATA].filter(Boolean).map(b=>path.join(b,'com.vercel.cli/Data/auth.json')).find(f=>fs.existsSync(f));
  const token=process.env.VERCEL_TOKEN||(location&&JSON.parse(fs.readFileSync(location,'utf8')).token);
  if(!token)throw Error('Existing official Vercel credential unavailable');
  return async function request(endpoint,{method='POST',body,headers={}}={}){
    const pathname=endpoint.split('?')[0];
    const regionOnly=pathname===`/v9/projects/${PROJECT}`&&method==='PATCH'&&JSON.stringify(body)===JSON.stringify({resourceConfig:{functionDefaultRegions:['gru1']}});
    if(!regionOnly&&![ `/v10/projects/${PROJECT}/env`, '/v13/deployments', '/v2/files' ].includes(pathname)&&!/^\/v13\/deployments\/dpl_[A-Za-z0-9]+\/promote$/.test(pathname))throw Error('Unapproved Vercel mutation endpoint');
    const url=new URL(endpoint,'https://api.vercel.com');if(url.origin!=='https://api.vercel.com')throw Error('Unexpected Vercel origin');url.searchParams.set('teamId',TEAM);
    const r=await fetch(url,{method,headers:{Authorization:`Bearer ${token}`,...headers},body:Buffer.isBuffer(body)?body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(90000)});
    if(!r.ok){let code='unavailable';try{const e=await r.json();if(/^[A-Za-z0-9_-]{1,80}$/.test(e?.error?.code||''))code=e.error.code;if(regionOnly&&typeof e?.error?.message==='string')code+=': '+e.error.message.replace(/[^A-Za-z0-9 .,;:()_/-]/g,'').slice(0,240);}catch{}throw Error(`KA Vercel operation HTTP ${r.status} (${pathname}, ${code}); payload suppressed`);}
    const text=await r.text();return text?JSON.parse(text):null;
  };
}
module.exports={officialVercelWriter};
