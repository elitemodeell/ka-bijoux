// Reviewed sources only, existing production project. Never changes env or links.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {prepare}=require('./prepare-storefront-source.cjs'),{readCurrentVercel,PROJECT,TEAM}=require('./current-vercel-readonly.cjs');
const {auditBrowserAccount}=require('./verify-storefront-vercel-account.cjs'),{officialVercelWriter}=require('./official-vercel-write.cjs');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'artifacts/home-adult-shortcut');
const digest=(bytes,algorithm='sha256')=>crypto.createHash(algorithm).update(bytes).digest('hex');
async function assertOfficialBaseline(expected){
 const identity=await auditBrowserAccount();assert(identity.authorized,'Browser login does not have access to the official KA team/project');
 const remote=await readCurrentVercel();assert.equal(remote.project.id,PROJECT);assert.equal(remote.project.accountId,TEAM);assert.equal(remote.project.name,'ka-bijoux-backend');assert.equal(remote.project.rootDirectory,'backend');assert.equal(remote.alias.deploymentId,expected,'Production changed; re-audit required');
 const commercialReceipt=path.join(out,'storefront-production-promotion.json'),publishedCommercial=fs.existsSync(commercialReceipt)?JSON.parse(fs.readFileSync(commercialReceipt)):null;
 const webOpen=publishedCommercial?.deployment===expected&&publishedCommercial?.webCommercial===true&&publishedCommercial?.currentAgeAndPrivateMediaPreserved===true;
 for(const key of ['ADULT_CATALOG_ENABLED','ADULT_MEDIA_PRIVATE_READY'])assert(webOpen?remote.environment[key]==='true':!remote.productionKeys.includes(key)||['','false'].includes(remote.environment[key]),'Expected web publication flag cannot be confirmed: '+key);
 assert(!remote.duplicate.length,'Duplicate production environment entries');
 const storage=remote.environment.SUPABASE_URL||remote.environment.NEXT_PUBLIC_SUPABASE_URL;assert.equal(storage,'https://sxohqngzypmxtmuulfoa.supabase.co');
 const readinessResponse=await fetch('https://kabijoux.com.br/api/app-store/readiness',{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000)});assert(readinessResponse.ok,'Official runtime readiness unavailable');const readiness=await readinessResponse.json();
 assert(readiness.ready===true&&readiness.contract==='ka-current-testflight-v1'&&readiness.adultEnabled===false&&['currentProject','adultClosed','schema','directDatabaseClosed'].every(key=>readiness.checks?.[key]===true),'Official runtime identity/security checks incomplete');
 for(const key of ['DATABASE_URL','DIRECT_URL'])if(remote.productionKeys.includes(key)){
  // Vercel intentionally never returns values marked sensitive. Preserve those
  // exact existing bindings; validate the official running service instead.
  if(remote.protectedVariables.includes(key)){assert(!remote.environment[key]);continue;}
  const url=new URL(remote.environment[key]);assert(url.hostname==='db.sxohqngzypmxtmuulfoa.supabase.co'||url.hostname.endsWith('.pooler.supabase.com')&&decodeURIComponent(url.username)==='postgres.sxohqngzypmxtmuulfoa','Supabase database mismatch');
 }
 assert.equal(remote.environment.DIDIT_APPLICATION_ID,'ce89e5bd-d8a8-4689-a14f-6270c24abfbf');assert.equal(remote.environment.DIDIT_WORKFLOW_ID,'a52f5d13-7505-4263-acf8-159b3a98810f');assert.equal(remote.environment.AGE_PUBLIC_ORIGIN,'https://kabijoux.com.br');
 for(const key of ['DIDIT_API_KEY','DIDIT_WEBHOOK_SECRET'])assert(remote.environment[key],'Published provider credential unreadable/missing');
 return remote;
}
async function main(){
 const prepared=prepare(),{files,report}=prepared,webCommercial=process.argv.includes('--web-commercial');
 if(!process.argv.includes('--deploy')){console.log(JSON.stringify({offline:true,files:files.size,overlay:report.overlay.length,published:false}));return;}
 const remote=await assertOfficialBaseline(report.expectedLiveBaseline);
 const regions=JSON.parse(files.get('backend/vercel.json').toString('utf8')).regions;assert.deepEqual(regions,['gru1'],'Existing KA Sao Paulo region must be preserved');assert.deepEqual(remote.project.resourceConfig?.functionDefaultRegions,regions,'Official Fluid compute region differs from existing repository configuration');
 const old=JSON.parse(fs.readFileSync(path.join(root,'artifacts/adult-media/private-transfer-plan.json'))),retired=JSON.parse(fs.readFileSync(path.join(root,'artifacts/adult-media/final-public-retirement-request.json'))),restricted=new Set([...old.sources.map(row=>row.contentSha256),...retired.objects.map(row=>row.sha256)].filter(Boolean));
 for(const[name,bytes]of files)if(/\.(png|jpe?g|webp|avif)$/i.test(name))assert(!restricted.has(digest(bytes)),'Restricted media in source');
 const request=officialVercelWriter(),bySha=new Map(),references=[];
 for(const[name,bytes]of files){const sha=digest(bytes,'sha1');references.push({file:name,sha,size:bytes.length});bySha.set(sha,bytes);}
 const receiptFile=path.join(out,'storefront-vercel-upload-receipt.json'),previousReceipt=path.join(out,'didit-vercel-upload-receipt.json');
 const uploaded=new Set([...(fs.existsSync(previousReceipt)?JSON.parse(fs.readFileSync(previousReceipt)).uploaded:[]),...(fs.existsSync(receiptFile)?JSON.parse(fs.readFileSync(receiptFile)).uploaded:[])]);
 const queue=[...bySha].filter(([sha])=>!uploaded.has(sha));let cursor=0,completed=0;
 await Promise.all(Array.from({length:4},async()=>{while(cursor<queue.length){const[sha,bytes]=queue[cursor++];await request('/v2/files',{body:bytes,headers:{'Content-Type':'application/octet-stream','Content-Length':String(bytes.length),'x-vercel-digest':sha}});uploaded.add(sha);completed++;fs.writeFileSync(receiptFile,JSON.stringify({project:PROJECT,at:new Date().toISOString(),uploaded:[...uploaded]}));if(completed%25===0)console.log(JSON.stringify({uploaded:completed,remaining:queue.length-completed}));}}));
 for(const row of report.overlay)assert.equal(digest(fs.readFileSync(path.join(root,row.path))),row.sha256,'Reviewed source changed');
 await assertOfficialBaseline(report.expectedLiveBaseline);
 const manifestSha256=digest(JSON.stringify(report.sourceFiles));
 if(webCommercial){const verified=JSON.parse(fs.readFileSync(path.join(out,'commercial-286-assets-verified.json')));assert(verified.privateBucket&&verified.ready===173&&verified.blocked.length===0,'Commercial photographic evidence incomplete');}
 const deployment=await request('/v13/deployments',{body:{name:remote.project.name,project:PROJECT,target:'production',autoAssignCustomDomains:false,source:'cli',files:references,...(webCommercial?{env:{ADULT_CATALOG_ENABLED:'true',ADULT_MEDIA_PRIVATE_READY:'true'}}:{}),projectSettings:{rootDirectory:'backend',sourceFilesOutsideRootDirectory:true,framework:'nextjs',buildCommand:remote.project.buildCommand,installCommand:remote.project.installCommand,outputDirectory:remote.project.outputDirectory,nodeVersion:remote.project.nodeVersion},meta:{kaRelease:webCommercial?'verified-commercial-adult-web':'protected-storefront-cascade',kaBaseline:report.expectedLiveBaseline,kaSourcePlanSha256:manifestSha256}},headers:{'Content-Type':'application/json'}});
 const result={at:new Date().toISOString(),id:deployment.id,url:deployment.url,readyState:deployment.readyState,project:PROJECT,team:TEAM,target:deployment.target,baseline:report.expectedLiveBaseline,manifestSha256,sourceFiles:references.length,overlay:report.overlay.length,regions,adultFlagsChanged:false,environmentChanged:false,projectLinksChanged:false,customDomainsAssigned:false,accountCheckConfirmed:true};
 result.webCommercial=webCommercial;result.candidateWebFlagsEnabled=webCommercial;
 fs.writeFileSync(path.join(out,'storefront-official-deployment.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}
if(require.main===module)main().catch(error=>{console.error(error.message);process.exitCode=2});module.exports={assertOfficialBaseline,digest};
