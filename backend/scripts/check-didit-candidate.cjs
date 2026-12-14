const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),assert=require('node:assert/strict');
const {readCurrentVercel,PROJECT,TEAM}=require('./current-vercel-readonly.cjs');
const root=path.resolve(__dirname,'../..'),output=path.join(root,'artifacts/home-adult-shortcut');
async function main(){
  const candidate=JSON.parse(fs.readFileSync(path.join(output,'didit-official-deployment.json'))),remote=await readCurrentVercel();
  const deployment=await remote.get(`/v13/deployments/${candidate.id}`);
  assert.equal(deployment.projectId,PROJECT);assert.equal(deployment.target,'production');assert.equal(deployment.readyState,'READY');
  const cli=path.join(process.env.APPDATA,'npm/node_modules/vercel/dist/vc.js');
  function request(route,args=[]){
    const result=execFileSync(process.execPath,[cli,'curl',route,'--deployment',candidate.id,'--scope',TEAM,'--','--silent','--show-error','--max-time','25',...args,'--write-out','\n%{http_code}\n%{redirect_url}'],{cwd:root,windowsHide:true,encoding:'utf8',maxBuffer:2*1024*1024,timeout:45000,stdio:['ignore','pipe','pipe']});
    const lines=result.trimEnd().split('\n');let redirect='';if(!/^\d{3}$/.test(lines.at(-1))){redirect=lines.pop();}const status=Number(lines.pop());return {status,body:lines.join('\n'),redirect};
  }
  const results=[];
  const status=request('/api/age-verification/status');assert.equal(status.status,200);assert.deepEqual(JSON.parse(status.body).data,{authenticated:false,state:'UNVERIFIED',allowed:false,available:true});results.push({test:'anonymous remains unverified/denied; real provider configured',passed:true});
  assert.equal(request('/api/age-verification/start',['--request','POST','--header','Authorization: Bearer invalid-contract-test','--header','Content-Type: application/json','--data','{"client":"ios"}']).status,401);results.push({test:'expired/invalid native authentication denied',passed:true});
  assert.equal(request('/api/age-verification/start',['--request','POST','--header','Origin: https://untrusted.invalid','--header','Authorization: Bearer invalid-contract-test']).status,403);results.push({test:'foreign browser origin denied',passed:true});
  assert.equal(request('/api/webhooks/age-verification',['--request','POST','--header',`X-Timestamp: ${Math.floor(Date.now()/1000)}`,'--header',`X-Signature: ${'0'.repeat(64)}`,'--header','Content-Type: application/json','--data','{}']).status,401);results.push({test:'invalid provider signature denied',passed:true});
  const callback=request('/api/age-verification/return?status=Approved&redirect=https://untrusted.invalid');assert.equal(callback.status,302);assert(/^com\.kabijoux\.app:\/\/acesso-18\/?$/.test(callback.redirect));results.push({test:'callback ignores claimed approval and external redirect',passed:true});
  const page=request('/maioridade');assert.equal(page.status,200);assert(page.body.includes('Verificar minha idade')||page.body.includes('Confirme sua maioridade'));results.push({test:'existing web gate renders',passed:true});
  const privacy=request('/privacidade');assert.equal(privacy.status,200);assert(privacy.body.includes('Didit'));results.push({test:'updated provider disclosure renders',passed:true});
  const report={at:new Date().toISOString(),deployment:candidate.id,project:PROJECT,productionTarget:true,protectionKeptEnabled:true,passed:true,tests:results,realDocumentaryChallengeCompleted:false};
  fs.writeFileSync(path.join(output,'didit-candidate-checks.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}
main().catch(error=>{console.error(error.message);process.exitCode=2;});
