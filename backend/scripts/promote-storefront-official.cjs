const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const {assertOfficialBaseline,digest}=require('./deploy-storefront-official.cjs'),{prepare}=require('./prepare-storefront-source.cjs');
const {PROJECT,TEAM}=require('./current-vercel-readonly.cjs');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'artifacts/home-adult-shortcut');
async function main(){
 const webCommercial=process.argv.includes('--web-commercial');
 const candidate=JSON.parse(fs.readFileSync(path.join(out,'storefront-official-deployment.json'))),checks=JSON.parse(fs.readFileSync(path.join(out,'storefront-candidate-checks.json'))),tests=JSON.parse(fs.readFileSync(path.join(out,webCommercial?'adult-platform-tests.json':process.argv.includes('--ios-reviewed')?'ios-reviewed-catalog-tests.json':'storefront-completion-tests.json')));
 assert.equal(candidate.project,PROJECT);assert.equal(candidate.team,TEAM);assert.equal(checks.deployment,candidate.id);assert.equal(checks.manifestSha256,candidate.manifestSha256);assert.equal(checks.passed,true);assert(checks.tests.length>=15&&checks.tests.every(row=>row.passed));assert.equal(tests.numFailedTests,0);assert(tests.numPassedTests>=1175);assert(Date.now()-Date.parse(checks.at)<3600000,'Candidate checks expired');
 const {report}=prepare();assert.equal(digest(JSON.stringify(report.sourceFiles)),candidate.manifestSha256,'Candidate source changed');
 const remote=await assertOfficialBaseline(candidate.baseline),deployment=await remote.get(`/v13/deployments/${candidate.id}`);assert.equal(deployment.projectId,PROJECT);if(candidate.regions)assert.deepEqual(deployment.regions,candidate.regions);assert.equal(deployment.readyState,'READY');assert.equal(deployment.meta.kaSourcePlanSha256,candidate.manifestSha256);
 if(webCommercial){
  assert.equal(candidate.webCommercial,true);assert.equal(candidate.candidateWebFlagsEnabled,true);assert.equal(tests.numFailedTestSuites,0);
  const applied=await require('./validate-adult-platform-release.cjs').validate(),evidence=JSON.parse(fs.readFileSync(path.join(out,'adult-platform-integration-evidence.json')));
  assert.equal(evidence.web.count,applied.counts.WEB_FULL.inStock);assert.equal(evidence.liveBlingPaymentGuard.products,applied.counts.WEB_FULL.inStock);
  assert.equal(evidence.native.count,applied.counts.APP_STORE.inStock);assert.equal(evidence.android.count,applied.counts.GOOGLE_PLAY.inStock);
  assert(evidence.privatePhotos.approvedBytesRead&&evidence.privatePhotos.unverifiedDenied&&evidence.privatePhotos.historicalUnapprovedDenied);
  assert(evidence.native.revokedCachedRequestDenied&&evidence.native.timings.every(r=>r.queries===1));
 }
 if(!process.argv.includes('--promote')){console.log(JSON.stringify({readyToPromote:true,id:candidate.id}));return;}
 const flagsAlreadyEnabled=['ADULT_CATALOG_ENABLED','ADULT_MEDIA_PRIVATE_READY'].every(key=>remote.environment[key]==='true');
 if(webCommercial&&!flagsAlreadyEnabled){
  const request=require('./official-vercel-write.cjs').officialVercelWriter();
  // Only the two existing web publication flags change. KYC/provider/bucket,
  // native distribution policies and all other environment bindings stay put.
  await request(`/v10/projects/${PROJECT}/env?upsert=true`,{body:['ADULT_CATALOG_ENABLED','ADULT_MEDIA_PRIVATE_READY'].map(key=>({key,value:'true',type:'encrypted',target:['production']})),headers:{'Content-Type':'application/json'}});
  const readback=await require('./current-vercel-readonly.cjs').readCurrentVercel();for(const key of ['ADULT_CATALOG_ENABLED','ADULT_MEDIA_PRIVATE_READY'])assert.equal(readback.environment[key],'true');
 }
 const cli=path.join(process.env.APPDATA,'npm/node_modules/vercel/dist/vc.js'),promotion=spawnSync(process.execPath,[cli,'promote',candidate.id,'--scope',TEAM,'--timeout','3m'],{cwd:root,windowsHide:true,encoding:'utf8',maxBuffer:1024*1024,timeout:200000});
 if(promotion.status!==0)throw Error('Official Vercel promotion failed; output suppressed. Inspect the existing project before retry.');
 const alias=await remote.get('/v4/aliases/kabijoux.com.br');assert.equal(alias.deploymentId,candidate.id,'Production alias not confirmed');
 const receipt={at:new Date().toISOString(),project:PROJECT,team:TEAM,deployment:candidate.id,previousDeployment:candidate.baseline,diditBaseline:report.diditBaseline||'dpl_5CecQVGjPQeVzX7kHRAWZ4mPrQCV',manifestSha256:candidate.manifestSha256,url:'https://kabijoux.com.br',storefront:'https://kabijoux.com.br/categoria/sex-shop',candidateChecksPassed:true,testsPassed:tests.numPassedTests,regions:deployment.regions,adultFlagsChanged:false,environmentChanged:false,projectLinksChanged:false,published:true};
 if(webCommercial)Object.assign(receipt,{webCommercial:true,adultFlagsChanged:!flagsAlreadyEnabled,environmentChanged:!flagsAlreadyEnabled,environmentChangedKeys:flagsAlreadyEnabled?[]:['ADULT_CATALOG_ENABLED','ADULT_MEDIA_PRIVATE_READY'],currentAgeAndPrivateMediaPreserved:true});
 const previousReceipt=path.join(out,'storefront-production-promotion.json');if(fs.existsSync(previousReceipt)){const previous=JSON.parse(fs.readFileSync(previousReceipt));fs.writeFileSync(path.join(out,`storefront-production-promotion-${previous.deployment}.json`),JSON.stringify(previous,null,2));}
 const published={...report,published:true,publishedDeployment:candidate.id,loginPerformed:true};
 fs.writeFileSync(path.join(out,'storefront-production-promotion.json'),JSON.stringify(receipt,null,2));fs.writeFileSync(path.join(out,'storefront-production-source-plan.json'),JSON.stringify(published,null,2));fs.writeFileSync(path.join(out,'storefront-published-source.json'),JSON.stringify(published,null,2));console.log(JSON.stringify(receipt));
}
main().catch(error=>{console.error(error.message);process.exitCode=2});
