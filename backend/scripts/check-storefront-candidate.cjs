// Read-only checks against a protected production-target candidate in the same
// official project. CLI access retains Vercel deployment protection.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),assert=require('node:assert/strict');
const {readCurrentVercel,PROJECT,TEAM}=require('./current-vercel-readonly.cjs');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'artifacts/home-adult-shortcut');
async function main(){
 const candidate=JSON.parse(fs.readFileSync(path.join(out,'storefront-official-deployment.json'))),remote=await readCurrentVercel();
 const deployment=await remote.get(`/v13/deployments/${candidate.id}`);assert.equal(deployment.projectId,PROJECT);if(candidate.regions)assert.deepEqual(deployment.regions,candidate.regions,'Deployment did not preserve configured database region');assert.equal(deployment.target,'production');assert.equal(deployment.readyState,'READY');assert.equal(deployment.meta.kaSourcePlanSha256,candidate.manifestSha256);
 const cli=path.join(process.env.APPDATA,'npm/node_modules/vercel/dist/vc.js');
 function request(route,args=[]){const value=execFileSync(process.execPath,[cli,'curl',route,'--deployment',candidate.id,'--scope',TEAM,'--','--silent','--show-error','--max-time','25',...args,'--write-out','\n%{http_code}\n%{redirect_url}'],{cwd:root,windowsHide:true,encoding:'utf8',maxBuffer:6*1024*1024,timeout:45000,stdio:['ignore','pipe','pipe']});const lines=value.trimEnd().split('\n');let redirect='';if(!/^\d{3}$/.test(lines.at(-1)))redirect=lines.pop();const status=Number(lines.pop());return {status,body:lines.join('\n'),redirect};}
 const tests=[],check=(name,fn)=>{fn();tests.push({name,passed:true});console.log(JSON.stringify({check:name,passed:true}));};
 check('anonymous age status denies access; Live service available',()=>{const r=request('/api/age-verification/status');assert.equal(r.status,200);assert.deepEqual(JSON.parse(r.body).data,{authenticated:false,state:'UNVERIFIED',allowed:false,available:true});});
 check('invalid native authentication denied',()=>assert.equal(request('/api/age-verification/start',['--request','POST','--header','Authorization: Bearer invalid-contract-test','--header','Content-Type: application/json','--data','{"client":"ios"}']).status,401));
 check('foreign browser origin denied',()=>assert.equal(request('/api/age-verification/start',['--request','POST','--header','Origin: https://untrusted.invalid','--header','Authorization: Bearer invalid-contract-test']).status,403));
 check('invalid webhook signature denied',()=>assert.equal(request('/api/webhooks/age-verification',['--request','POST','--header',`X-Timestamp: ${Math.floor(Date.now()/1000)}`,'--header',`X-Signature: ${'0'.repeat(64)}`,'--header','Content-Type: application/json','--data','{}']).status,401));
 check('callback ignores URL approval and external destination',()=>{const r=request('/api/age-verification/return?status=Approved&redirect=https://untrusted.invalid');assert.equal(r.status,302);assert(/^com\.kabijoux\.app:\/\/acesso-18\/?$/.test(r.redirect));});
 check('compact age page renders',()=>{const r=request('/maioridade');assert.equal(r.status,200);assert(r.body.includes('Sex Shop +18'));assert(r.body.includes('Um espa'));});
 check('documentary privacy disclosure retained',()=>{const r=request('/privacidade');assert.equal(r.status,200);assert(r.body.includes('Didit'));});
 for(const route of ['/categoria/sex-shop','/categoria/sex-shop/lubrificantes'])check('unverified storefront denied '+route,()=>{const r=request(route);assert([302,303,307,308].includes(r.status));assert(r.redirect.endsWith('/maioridade'));});
 check('adult catalogue denies requests without current documentary proof',()=>assert.equal(request('/api/products?line=adult&pageSize=1').status,403));
 check('private media denied without proof',()=>assert.equal(request('/api/adult/media/release-security-probe').status,403));
 check('native reviewed selection denies a spoofed preference header without proof',()=>assert.equal(request('/api/app-store/adult-catalog',['--header','x-ka-reviewed-catalog: reviewed-v1']).status,403));
 check('native reviewed selection denies an invalid bearer',()=>assert.equal(request('/api/app-store/adult-catalog',['--header','x-ka-reviewed-catalog: reviewed-v1','--header','Authorization: Bearer invalid-contract-test']).status,403));
 check('native private media denies missing proof',()=>assert.equal(request('/api/app-store/adult-media/release-security-probe',['--header','x-ka-reviewed-catalog: reviewed-v1']).status,403));
 check('Google personal care selection rejects an unauthenticated preference',()=>assert.equal(request('/api/mobile/adult-catalog',['--header','x-ka-reviewed-catalog: reviewed-v1']).status,403));
 check('Google personal care rejects an invalid bearer',()=>assert.equal(request('/api/mobile/adult-catalog',['--header','x-ka-reviewed-catalog: reviewed-v1','--header','Authorization: Bearer invalid-contract-test']).status,403));
 check('Google private photographs reject missing current proof',()=>assert.equal(request('/api/mobile/adult-media/release-security-probe',['--header','x-ka-reviewed-catalog: reviewed-v1']).status,403));
 check('public Google catalogue does not leak age-protected care',()=>{const r=request('/api/mobile/products?category=sex-shop&pageSize=1');assert.equal(r.status,200);assert.equal(JSON.parse(r.body).data.products.length,0);});
 check('existing cart requires authentication',()=>assert.equal(request('/api/cart').status,401));
 if(candidate.webCommercial)check('scheduled commerce synchronization rejects missing secret',()=>assert.equal(request('/api/cron/adult-commercial').status,401));
 check('APP_STORE readiness remains safe',()=>{const r=request('/api/app-store/readiness');assert.equal(r.status,200);const value=JSON.parse(r.body);assert.equal(value.ready,true);assert.equal(value.adultEnabled,false);assert.equal(value.checks.adultClosed,true);});
 check('APP_STORE retains reviewed general products only',()=>{const r=request('/api/app-store/products?pageSize=3');assert.equal(r.status,200);const products=JSON.parse(r.body).data.products;assert(products.length>0);assert(products.every(p=>p.category?.slug!=='sex-shop'&&p.contentClassification!=='ADULT_PRODUCT'));});
 check('home cascade and commercial presentation render',()=>{const r=request('/');assert.equal(r.status,200);assert(r.body.includes('data-product-id'));assert(r.body.includes('aspect-ratio:0.72'));assert(/Pix|PIX/.test(r.body));});
 check('commercial review requires an authenticated administrator',()=>{const r=request('/admin/produtos/revisao-18');assert([302,303,307,308].includes(r.status));assert(r.redirect.includes('/admin/login'));});
 check('commercial review metadata denied anonymously',()=>assert.equal(request('/api/admin/adult-commercial').status,403));
 check('commercial decisions denied anonymously',()=>assert.equal(request('/api/admin/adult-commercial',['--request','POST','--header','Origin: https://kabijoux.com.br','--header','Content-Type: application/json','--data','{}']).status,403));
 check('stock reconciliation denied anonymously',()=>assert.equal(request('/api/admin/adult-commercial/stock',['--request','POST','--header','Origin: https://kabijoux.com.br','--header','Content-Type: application/json','--data','{}']).status,403));
 check('commercial decisions reject foreign origin',()=>assert.equal(request('/api/admin/adult-commercial',['--request','POST','--header','Origin: https://untrusted.invalid','--header','Content-Type: application/json','--data','{}']).status,403));
 const report={at:new Date().toISOString(),deployment:candidate.id,project:PROJECT,manifestSha256:candidate.manifestSha256,productionTarget:true,protectionKeptEnabled:true,regions:deployment.regions,passed:true,tests,liveCustomerImpersonated:false,livePurchasesExecuted:false};
 fs.writeFileSync(path.join(out,'storefront-candidate-checks.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({passed:true,checks:tests.length,deployment:candidate.id}));
}
main().catch(e=>{console.error(e.message);process.exitCode=2});
