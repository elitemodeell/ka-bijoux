// Record only this authorized change without checking out or altering the
// user's current HEAD, normal index, unrelated work or service credentials.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'artifacts/home-adult-shortcut');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const git=(args,options={})=>execFileSync('git',args,{cwd:root,encoding:'utf8',windowsHide:true,...options}).trim();
const read=f=>JSON.parse(fs.readFileSync(path.join(out,f)));
function main(){
 const release=read('ios-official-hygiene-release.json'),preservation=read('testflight-56-catalog-preservation.json'),tests=read('ios-reviewed-catalog-tests.json'),production=read('storefront-production-promotion.json'),apple=read('ios-apple-testflight-57.json');
 assert.equal(release.applied,2);assert(release.allProductGalleriesVerifiedUnchanged&&release.allProductPricesAndStocksVerifiedUnchanged);
 assert.equal(preservation.galleriesPreserved,107);assert.equal(preservation.penDraftAssetsHashVerified,7);assert(preservation.privateBucket);
 assert.equal(tests.numFailedTests,0);assert(tests.numPassedTests>=1275);
 assert(production.published&&production.candidateChecksPassed);assert.equal(production.project,'prj_WZUX6Kg54AnzPuwBHdWzoKyqaDKG');
 assert.equal(apple.build,'57');assert(apple.readyForInternalTesting&&apple.includesBuild);
 const report={at:new Date().toISOString(),catalogue:'OFFICIAL',released:release.products,remainingAdultRecords:196,remainingInPrior22:20,version:'1.1.4',build:57,newBuildNeededForTheseProducts:false,appleState:apple.candidate.internalBuildState,backendDeployment:production.deployment,url:production.url,tests:{passed:tests.numPassedTests,failed:0,officialReadonlyHandlerTests:2,visualLayouts:8,typescriptPassed:true,candidateChecks:23},galleriesPreserved:107,draftsPreserved:7,userAllowlistCreated:false,parallelCatalogueCreated:false,physicalIPhoneTested:false,livePaymentCreated:false};
 fs.writeFileSync(path.join(out,'ios-official-hygiene-delivery.json'),JSON.stringify(report,null,2));
 const branch='refs/heads/codex/ka-bijoux-storefront-20261214',parent='e36689cfb6d7ff73605f08408831366d71bab03e';
 assert.equal(git(['rev-parse',branch]),parent);assert.equal(git(['remote','get-url','origin']),'https://github.com/elitemodeell/ka-bijoux.git');
 const files=['backend/app/api/admin/app-store-distribution/route.ts','backend/app/admin/produtos/revisao-18/page.tsx','backend/tests/app-store-adult-review.test.ts','backend/tests/app-store-official-hygiene.integration.test.ts','backend/scripts/release-reviewed-ios-hygiene.cjs','backend/scripts/verify-testflight-56-catalog-preservation.cjs','backend/scripts/record-ios-official-hygiene-release.cjs','backend/docs/IOS_OFFICIAL_CATALOG_RELEASE_20261215.md','mobile/scripts/verify-age-access-ui.cjs','mobile/scripts/testflight-internal-notes.cjs',...['ios-official-hygiene-release.json','ios-official-hygiene-handler-evidence.json','ios-official-hygiene-delivery.json','testflight-56-catalog-preservation.json','testflight-57-existing-product-decisions.json','testflight-57-internal-notes.json','ios-apple-testflight-57.json','storefront-candidate-checks.json','storefront-production-promotion.json'].map(f=>'artifacts/home-adult-shortcut/'+f)];
 for(const file of files)assert(!/X-Amz-(Signature|Credential)=|-----BEGIN (EC |RSA )?PRIVATE KEY-----|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\./.test(fs.readFileSync(path.join(root,file),'utf8')),'Sensitive content: '+file);
 const head=git(['rev-parse','HEAD']),index=path.resolve(root,git(['rev-parse','--git-path','index'])),indexHash=hash(fs.readFileSync(index)),env={...process.env,GIT_INDEX_FILE:path.join(out,'ios-official-hygiene.index')};
 git(['read-tree',parent],{env});git(['add','-f','--',...files],{env});
 const changed=git(['diff','--cached','--name-only',parent],{env}).split('\n').filter(Boolean);assert(changed.every(p=>files.includes(p)));
 const tree=git(['write-tree'],{env}),commit=git(['commit-tree',tree,'-p',parent],{input:'fix(ios): serve two reviewed hygiene products in official TestFlight57 catalogue\n\nUse existing Didit customer authorization and official private galleries. Remove universal supplier-document form prerequisites, register exact-SKU photo provenance and individual internal compatibility decisions, retain all other product holds and channels. Verify actual official data through catalogue/detail/media/direct-selection handlers and eight native-screen layouts, without impersonating a customer or charging a payment.\n'});
 git(['update-ref',branch,commit,parent]);assert.equal(git(['rev-parse','HEAD']),head);assert.equal(hash(fs.readFileSync(index)),indexHash);
 fs.writeFileSync(path.join(out,'ios-official-hygiene-commit.json'),JSON.stringify({at:new Date().toISOString(),commit,parent,branch:branch.slice(11),pushed:false,headPreserved:true,indexPreserved:true,files:changed},null,2));
 console.log(JSON.stringify({commit,files:changed.length,backendPublished:true,productsReleased:2,build:57,pushed:false,headAndIndexPreserved:true}));
}
main();
