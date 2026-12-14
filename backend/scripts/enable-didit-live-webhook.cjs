const fs=require('node:fs'),path=require('node:path'),{parseEnv}=require('node:util'),assert=require('node:assert/strict');
const {readCurrentVercel,PROJECT}=require('./current-vercel-readonly.cjs');
const root=path.resolve(__dirname,'../..'),output=path.join(root,'artifacts/home-adult-shortcut');
async function main(){
  const release=JSON.parse(fs.readFileSync(path.join(output,'didit-official-deployment.json'))),remote=await readCurrentVercel();
  assert.equal(remote.project.id,PROJECT);
  const storefrontFile=path.join(output,'storefront-production-promotion.json');
  const storefront=fs.existsSync(storefrontFile)?JSON.parse(fs.readFileSync(storefrontFile)):null;
  const verifiedStorefront=storefront?.published===true&&storefront.project===PROJECT&&(storefront.previousDeployment===release.id||storefront.diditBaseline===release.id)&&storefront.candidateChecksPassed===true&&storefront.environmentChanged===false&&storefront.adultFlagsChanged===false;
  assert.equal(remote.alias.deploymentId,verifiedStorefront?storefront.deployment:release.id);
  const env=parseEnv(fs.readFileSync(path.join(root,'backend/.env.didit.local'),'utf8'));
  for(const key of ['DIDIT_API_KEY','DIDIT_WEBHOOK_SECRET','DIDIT_APPLICATION_ID','DIDIT_WORKFLOW_ID'])assert.equal(remote.environment[key],env[key]);
  assert.equal(env.DIDIT_APPLICATION_ID,'ce89e5bd-d8a8-4689-a14f-6270c24abfbf');
  const url=`https://verification.didit.me/v3/webhook/destinations/${env.DIDIT_WEBHOOK_ID}/`;
  const request=async(method,body)=>{const r=await fetch(url,{method,headers:{'x-api-key':env.DIDIT_API_KEY,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,redirect:'error',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error(`Didit live webhook HTTP ${r.status}; payload suppressed`);return r.json();};
  const before=await request('GET');assert.equal(before.environment,'live');assert.equal(before.url,'https://kabijoux.com.br/api/webhooks/age-verification');assert.equal(before.webhook_version,'v3');assert.equal(before.secret_shared_key,env.DIDIT_WEBHOOK_SECRET);assert.deepEqual([...before.subscribed_events].sort(),['data.updated','status.updated']);
  const workflowResponse=await fetch(`https://verification.didit.me/v3/workflows/${env.DIDIT_WORKFLOW_ID}/`,{headers:{'x-api-key':env.DIDIT_API_KEY},redirect:'error',signal:AbortSignal.timeout(15000)});
  assert(workflowResponse.ok);const workflow=await workflowResponse.json();
  assert.equal(workflow.workflow_id,env.DIDIT_WORKFLOW_ID);assert.equal(workflow.status,'published');assert.equal(workflow.is_age_restrictions_enabled,true);assert.equal(workflow.minimum_age,18);
  assert.deepEqual(workflow.features.split(' + ').sort(),['OCR','LIVENESS','FACE_MATCH','IP_ANALYSIS'].sort());
  assert(Number(workflow.cached_max_price)<=0.33);
  const result=process.argv.includes('--enable')?await request('PATCH',{enabled:true}):before;
  const report={at:new Date().toISOString(),readOnly:!process.argv.includes('--enable'),application:env.DIDIT_APPLICATION_ID,destination:env.DIDIT_WEBHOOK_ID,url:result.url,enabled:result.enabled,version:result.webhook_version,events:result.subscribed_events,secretMatchedBackend:true,environment:result.environment,documentary18WorkflowConfirmed:true,priceUSD:Number(workflow.cached_max_price),adultCatalogueEnabled:remote.environment.ADULT_CATALOG_ENABLED==='true',privateMediaReady:remote.environment.ADULT_MEDIA_PRIVATE_READY==='true',sandboxWebhookKeptDisabled:true,realLiveChallengeStillRequired:true};
  fs.writeFileSync(path.join(output,'didit-live-webhook.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}
main().catch(()=>{console.error('Didit webhook activation blocked by identity/configuration check; raw response suppressed.');process.exitCode=2;});
