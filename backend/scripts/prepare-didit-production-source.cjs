const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {readCurrentVercel}=require('./current-vercel-readonly.cjs');
const {readProductionRuntime}=require('./read-production-runtime.cjs');
const root=path.resolve(__dirname,'../..'),output=path.join(root,'artifacts/home-adult-shortcut');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const overlay=[
  'backend/lib/age-verification/didit.ts','backend/lib/age-verification/didit-service.ts','backend/lib/age-verification/provider.ts','backend/lib/age-verification/service.ts',
  'backend/app/api/age-verification/start/route.ts','backend/app/api/age-verification/status/route.ts','backend/app/api/age-verification/return/route.ts',
  'backend/app/api/webhooks/age-verification/route.ts','backend/components/loja/AdultAccessGate.tsx','backend/app/(loja)/privacidade/page.tsx',
  'backend/components/loja/QuickCategoryBar.tsx','backend/components/loja/KABijouxStories.tsx',
];
async function plan(){
  const currentBaseline=path.join(output,'didit-production-baseline-current.json');
  let baseline=JSON.parse(fs.readFileSync(fs.existsSync(currentBaseline)?currentBaseline:path.join(output,'didit-production-baseline.json')));
  const remote=await readCurrentVercel();
  if(remote.project.name!=='ka-bijoux-backend'||remote.project.rootDirectory!=='backend')throw Error('Official project identity mismatch');
  if(baseline.deployment!==remote.alias.deploymentId){
    const previous=JSON.parse(fs.readFileSync(path.join(output,'didit-official-deployment.json'))),source=JSON.parse(fs.readFileSync(path.join(output,'didit-production-source-plan.json')));
    const deployed=await remote.get(`/v13/deployments/${remote.alias.deploymentId}`);
    if(previous.id!==deployed.id||deployed.projectId!==remote.project.id||previous.baseline!==baseline.deployment||source.baseline!==baseline.deployment||deployed.meta?.kaSourcePlanSha256!==sha(JSON.stringify(source.overlay)))throw Error('Unrecognized production source transition; re-audit required');
    const rows=new Map(baseline.files.map(row=>[row.path,row]));
    for(const row of [...source.preservedFromProduction,...source.overlay])rows.set(row.path,{path:row.path,sha256:row.sha256});
    baseline={deployment:deployed.id,previousDeployment:baseline.deployment,sourcePlanSha256:deployed.meta.kaSourcePlanSha256,files:[...rows.values()]};
    fs.writeFileSync(currentBaseline,JSON.stringify(baseline,null,2));
  }
  const preservedPath=path.join(output,'didit-production-preserved-files.json');
  let preserved=fs.existsSync(preservedPath)?JSON.parse(fs.readFileSync(preservedPath)):null;
  const originalsStillMatch=preserved?.files.every(file=>baseline.files.some(row=>row.path===file.path&&row.sha256===file.sha256));
  if(!preserved||(!originalsStillMatch&&preserved.deployment!==baseline.deployment)){
    const names=new Set(['shared/revalidated-home-cache.cjs','backend/scripts/check-homologation.cjs','backend/prisma/staging/bootstrap-manifest.json','backend/types/stories.ts','backend/types/web-push.d.ts']);
    const originals=await readProductionRuntime(remote,row=>console.log(JSON.stringify(row)),names);
    if([...names].some(name=>!originals.has(name)))throw Error('Required original production dependency not found');
    preserved={deployment:baseline.deployment,files:[...originals].map(([name,bytes])=>({path:name,sha256:sha(bytes),data:bytes.toString('base64')}))};
    fs.writeFileSync(preservedPath,JSON.stringify(preserved,null,2));
  }
  const files=new Map(),allowed=new Set(overlay),retained=new Map(preserved.files.map(f=>[f.path,f]));
  for(const row of baseline.files){
    const original=retained.get(row.path),bytes=original?Buffer.from(original.data,'base64'):fs.readFileSync(path.join(root,row.path));
    if(!allowed.has(row.path)&&sha(bytes)!==row.sha256)throw Error('Unrelated production difference blocks publication: '+row.path);
    files.set(row.path,bytes);
  }
  for(const row of preserved.files){const bytes=Buffer.from(row.data,'base64');if(sha(bytes)!==row.sha256)throw Error('Preserved source integrity failure');files.set(row.path,bytes);}
  for(const name of overlay)files.set(name,fs.readFileSync(path.join(root,name)));
  for(const name of ['package.json','backend/package.json','shared/package.json','backend/types/stories.ts','backend/middleware.ts','backend/prisma/schema.prisma'])if(!files.has(name))throw Error('Required production source missing: '+name);
  const report={at:new Date().toISOString(),baseline:baseline.deployment,project:remote.project.id,projectCopyCreated:false,files:files.size,totalBytes:[...files.values()].reduce((n,b)=>n+b.length,0),overlay:overlay.map(name=>({path:name,sha256:sha(files.get(name))})),unrelatedLocalFilesUploaded:false,preservedFromProduction:preserved.files.map(f=>({path:f.path,sha256:f.sha256}))};
  fs.writeFileSync(path.join(output,'didit-production-source-plan.json'),JSON.stringify(report,null,2));
  return {files,report,remote};
}
if(require.main===module)plan().then(({report})=>console.log(JSON.stringify(report))).catch(e=>{console.error(e.message);process.exitCode=2;});
module.exports={plan,overlay};
