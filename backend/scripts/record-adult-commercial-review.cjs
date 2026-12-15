// Commit only this task into the existing scoped branch, preserving HEAD and
// the user's ordinary index and all unrelated tracked/untracked work.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'artifacts/home-adult-shortcut'),branch='refs/heads/codex/ka-bijoux-storefront-20261214',parent='c73736e034274bd7fed4ab9b1298e491bf354c8b';
const selected=[
 'backend/lib/adult-commercial.ts','backend/lib/adult-bling-stock.ts','backend/lib/adult-purchase-stock.ts','backend/lib/adult-storefront.ts','backend/lib/admin-permissions.ts','backend/lib/checkout/checkout-service.ts',
 'backend/app/admin/produtos/revisao-18/page.tsx','backend/app/api/admin/adult-commercial/route.ts','backend/app/api/admin/adult-commercial/stock/route.ts','backend/components/admin/admin-navigation.ts','backend/components/loja/ProductListingPage.tsx',
 'backend/tests/adult-commercial.test.ts','backend/tests/adult-commercial-api.test.ts','backend/tests/adult-purchase-stock.test.ts','backend/tests/adult-listing-stock.test.ts','backend/tests/checkout-service.test.ts',
 'backend/scripts/adult-commercial-context.cjs','backend/scripts/prepare-adult-commercial-review.cjs','backend/scripts/reconcile-adult-commercial-stock.cjs','backend/scripts/audit-adult-commercial-gates.cjs','backend/scripts/check-adult-commercial-visual.cjs','backend/scripts/prepare-storefront-source.cjs','backend/scripts/check-storefront-candidate.cjs','backend/scripts/record-adult-commercial-review.cjs',
];
const hash=b=>crypto.createHash('sha256').update(b).digest('hex'),git=(args,options={})=>execFileSync('git',args,{cwd:root,encoding:'utf8',windowsHide:true,...options}).trim();
const index=path.resolve(root,git(['rev-parse','--git-path','index'])),indexHash=fs.existsSync(index)?hash(fs.readFileSync(index)):null,head=git(['rev-parse','HEAD']);
assert.equal(git(['remote','get-url','origin']),'https://github.com/elitemodeell/ka-bijoux.git');assert.equal(git(['rev-parse',branch]),parent);
const env={...process.env,GIT_INDEX_FILE:path.join(out,'adult-commercial-review.index')};
git(['read-tree',parent],{env});git(['add','--',...selected],{env});const tree=git(['write-tree'],{env});
const commit=git(['commit-tree',tree,'-p',parent],{input:'feat: prepare private adult commercial review and reconcile ERP stock\n\nKeep original-photo gates and APP_STORE restrictions, audit explicit admin decisions and fail closed on unavailable live ERP stock at payment.\n'});
git(['update-ref',branch,commit,parent]);assert.equal(git(['rev-parse','HEAD']),head);assert.equal(fs.existsSync(index)?hash(fs.readFileSync(index)):null,indexHash);
const files=git(['diff-tree','--no-commit-id','--name-only','-r',commit]).split('\n').filter(Boolean),receipt={at:new Date().toISOString(),commit,parent,branch:branch.slice(11),pushed:false,mainPreserved:true,ordinaryIndexPreserved:true,unrelatedFilesNotStaged:true,newWorktree:false,files};fs.writeFileSync(path.join(out,'adult-commercial-review-commit.json'),JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt));
