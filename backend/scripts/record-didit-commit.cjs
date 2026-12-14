// Record only this delivery, preserving main, the user's index and other changes.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process'),{parseEnv}=require('node:util');
const root=path.resolve(__dirname,'../..'),base='6b8147180739836c9d52b5366659548a349c3520';
const files=[
 'backend/lib/age-verification/didit.ts','backend/lib/age-verification/didit-service.ts','backend/lib/age-verification/provider.ts','backend/lib/age-verification/service.ts','backend/lib/age-verification/README.md',
 'backend/app/api/age-verification/start/route.ts','backend/app/api/age-verification/status/route.ts','backend/app/api/age-verification/return/route.ts','backend/app/api/webhooks/age-verification/route.ts',
 'backend/components/loja/AdultAccessGate.tsx','backend/app/(loja)/privacidade/page.tsx',
 'mobile/app/acesso-18.tsx','mobile/hooks/useAgeVerification.ts','mobile/lib/age-assurance.ts','mobile/lib/didit-verification.ts','mobile/services/api.ts','mobile/eas.json','mobile/scripts/build-ios-without-project-copy.cjs',
 'backend/tests/didit-http.test.ts','backend/tests/didit-provider.test.ts','backend/tests/didit-service.test.ts','backend/tests/didit-webhook-route.test.ts','backend/tests/native-age-flow.test.ts','backend/tests/testflight-security.test.ts',
 ...['audit-didit-account','audit-didit-live-proof','check-didit-candidate','check-didit-client-secrets','configure-didit-workflows','current-vercel-readonly','deploy-didit-official','didit-mcp-client','enable-didit-live-webhook','official-vercel-write','prepare-didit-production-source','provision-didit-keys','provision-didit-webhooks','read-production-runtime','test-didit-sandbox','record-didit-commit'].map(name=>'backend/scripts/'+name+'.cjs'),
].sort();
function main(){
 const ordinary=args=>execFileSync('git',args,{cwd:root,encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','pipe']}).trim();
 if(ordinary(['remote','get-url','origin'])!=='https://github.com/elitemodeell/ka-bijoux.git')throw Error('Repository mismatch');
 if(ordinary(['branch','--show-current'])!=='main')throw Error('Current branch changed; preserve it and review before recording');
 const branch='codex/ka-bijoux-didit-20261214',followup=process.argv.includes('--followup');
 const parent=followup?ordinary(['rev-parse','refs/heads/'+branch]):base;
 const secrets=Object.entries(parseEnv(fs.readFileSync(path.join(root,'backend/.env.didit.local'),'utf8'))).filter(([k,v])=>/API_KEY|WEBHOOK_SECRET/.test(k)&&v.length>=24).map(([,v])=>v);
 for(const name of files){const text=fs.readFileSync(path.join(root,name),'utf8');if(secrets.some(secret=>text.includes(secret)))throw Error('Credential detected in proposed commit');}
 const index=path.join(root,'.git','ka-didit-index-'+crypto.randomUUID()),env={...process.env,GIT_INDEX_FILE:index};
 const git=args=>execFileSync('git',args,{cwd:root,env,encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','pipe']}).trim();
 const beforeHead=ordinary(['rev-parse','HEAD']),beforeIndex=ordinary(['write-tree']);
 git(['read-tree',parent]);git(['add','--',...files]);const tree=git(['write-tree']);
 if(tree===ordinary(['rev-parse',parent+'^{tree}']))throw Error('No new delivery changes; previous commit preserved');
 const commit=git(['commit-tree',tree,'-p',parent,'-m',followup?'fix(release): validate Didit safety before internal TestFlight tests':'feat(age): integrate Didit documentary verification and safe native return','-m','Keep APP_STORE catalogue and adult/private-media gates unchanged. Validate the real Live challenge in the requested internal TestFlight before claiming production readiness. Record this delivery only; preserve the existing working tree and main index.']);
 git(['update-ref','refs/heads/'+branch,commit,followup?parent:'0'.repeat(40)]);
 if(ordinary(['rev-parse','HEAD'])!==beforeHead||ordinary(['write-tree'])!==beforeIndex)throw Error('Main/index unexpectedly changed');
 const report={at:new Date().toISOString(),commit,branch,parentCommit:parent,parentVisualCommit:base,mainPreserved:true,userIndexPreserved:true,localOnly:true,gitHubPushPermission:false,files,existingUncommittedWorkExcluded:true};
 fs.writeFileSync(path.join(root,'artifacts/home-adult-shortcut/didit-commit.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}
main();
