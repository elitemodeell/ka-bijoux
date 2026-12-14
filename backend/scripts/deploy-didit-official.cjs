// Release only the reviewed overlay in the existing official production project.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{parseEnv}=require('node:util');
const {plan}=require('./prepare-didit-production-source.cjs'),{officialVercelWriter}=require('./official-vercel-write.cjs');
const root=path.resolve(__dirname,'../..'),output=path.join(root,'artifacts/home-adult-shortcut');
const digest=(bytes,algorithm='sha256')=>crypto.createHash(algorithm).update(bytes).digest('hex');
async function main(){
  const {files,report,remote}=await plan();
  if(!process.argv.includes('--deploy')){console.log(JSON.stringify(report));return;}
  if(remote.environment.ADULT_CATALOG_ENABLED==='true'||remote.environment.ADULT_MEDIA_PRIVATE_READY==='true')throw Error('Adult flags differ from the approved closed baseline');
  const old=JSON.parse(fs.readFileSync(path.join(root,'artifacts/adult-media/private-transfer-plan.json'))),current=JSON.parse(fs.readFileSync(path.join(root,'artifacts/adult-media/final-public-retirement-request.json')));
  const restricted=new Set([...old.sources.map(x=>x.contentSha256),...current.objects.map(x=>x.sha256)].filter(Boolean));
  for(const [name,bytes]of files)if(/\.(png|jpe?g|webp|avif)$/i.test(name)&&restricted.has(digest(bytes)))throw Error('Restricted image blocks source publication');
  const request=officialVercelWriter(),bySha=new Map(),references=[];
  for(const [name,bytes]of files){const sha=digest(bytes,'sha1');references.push({file:name,sha,size:bytes.length});if(!bySha.has(sha))bySha.set(sha,bytes);}
  const receiptFile=path.join(output,'didit-vercel-upload-receipt.json');
  const uploaded=new Set(fs.existsSync(receiptFile)?JSON.parse(fs.readFileSync(receiptFile)).uploaded:[]);
  const queue=[...bySha].filter(([sha])=>!uploaded.has(sha));let cursor=0,completed=0;
  await Promise.all(Array.from({length:4},async()=>{while(cursor<queue.length){const [sha,bytes]=queue[cursor++];await request('/v2/files',{body:bytes,headers:{'Content-Type':'application/octet-stream','Content-Length':String(bytes.length),'x-vercel-digest':sha}});uploaded.add(sha);completed++;
    fs.writeFileSync(receiptFile,JSON.stringify({project:remote.project.id,at:new Date().toISOString(),uploaded:[...uploaded]}));
    if(completed%50===0)console.log(JSON.stringify({uploaded:completed,remaining:queue.length-completed}));
  }}));
  const env=parseEnv(fs.readFileSync(path.join(root,'backend/.env.didit.local'),'utf8'));
  for(const item of report.overlay)if(digest(fs.readFileSync(path.join(root,item.path)))!==item.sha256)throw Error('Reviewed source changed during upload; deployment blocked');
  const names=['DIDIT_API_KEY','DIDIT_APPLICATION_ID','DIDIT_WORKFLOW_ID','DIDIT_WEBHOOK_SECRET','AGE_PUBLIC_ORIGIN'];
  if(env.DIDIT_APPLICATION_ID!=='ce89e5bd-d8a8-4689-a14f-6270c24abfbf'||env.AGE_PUBLIC_ORIGIN!=='https://kabijoux.com.br')throw Error('Didit production identity mismatch');
  const additions=[];for(const key of names){if(!env[key])throw Error('Required backend secret missing');if(remote.productionKeys.includes(key)){if(remote.environment[key]!==env[key])throw Error('Existing production secret differs; preserved without overwrite');}else additions.push({key,value:env[key],type:'encrypted',target:['production']});}
  if(additions.length)await request(`/v10/projects/${remote.project.id}/env`,{body:additions,headers:{'Content-Type':'application/json'}});
  const payload={name:remote.project.name,project:remote.project.id,target:'production',autoAssignCustomDomains:false,source:'cli',files:references,
    projectSettings:{rootDirectory:'backend',sourceFilesOutsideRootDirectory:true,framework:'nextjs',buildCommand:remote.project.buildCommand,installCommand:remote.project.installCommand,outputDirectory:remote.project.outputDirectory,nodeVersion:remote.project.nodeVersion},
    meta:{kaRelease:'didit-documentary-age-verification',kaBaseline:report.baseline,kaSourcePlanSha256:digest(JSON.stringify(report.overlay))}};
  const deployment=await request('/v13/deployments',{body:payload,headers:{'Content-Type':'application/json'}});
  const result={at:new Date().toISOString(),id:deployment.id,url:deployment.url,readyState:deployment.readyState,project:remote.project.id,target:deployment.target,autoAssignCustomDomains:deployment.autoAssignCustomDomains,baseline:report.baseline,adultFlagsChanged:false,uploadedFiles:references.length};
  fs.writeFileSync(path.join(output,'didit-official-deployment.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}
main().catch(error=>{console.error(error.message);process.exitCode=2;});
