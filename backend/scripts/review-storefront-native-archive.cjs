// Reconstruct the previous small source inventory from its retained archive,
// without extracting/copying the project, then review only the intended delta.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'artifacts/adult-media'),qa=path.join(root,'artifacts/home-adult-shortcut');
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
async function main(){
 const current=JSON.parse(fs.readFileSync(path.join(out,'direct-eas-archive-inventory.json')));
 const resultFile=path.join(out,'direct-eas-archive-result-54.json');
 if(!fs.existsSync(resultFile)){const previous=JSON.parse(fs.readFileSync(path.join(out,'direct-eas-archive-result.json')));assert.equal(previous.buildNumber,'54');fs.writeFileSync(resultFile,JSON.stringify(previous,null,2));}
 const previous=JSON.parse(fs.readFileSync(resultFile)),tar=require(require.resolve('tar',{paths:[require('../../mobile/scripts/direct-eas-archive.cjs').cliPaths().build]})),files=[];
 await tar.list({file:path.join(out,previous.archiveFilename),onentry:entry=>{assert.equal(entry.type,'File');assert(entry.path.startsWith('project/'));const digest=crypto.createHash('sha256');entry.on('data',bytes=>digest.update(bytes));entry.on('end',()=>files.push({path:entry.path.slice(8),size:entry.size,sha256:digest.digest('hex')}));}});
 files.sort((a,b)=>a.path.localeCompare(b.path));assert.equal(sha(JSON.stringify(files)),previous.sourceListSha256,'Retained 54 archive does not match the original source manifest');
 const before=new Map(files.map(row=>[row.path,row.sha256])),after=new Map(current.files.map(row=>[row.path,row.sha256]));
 const changed=current.files.filter(row=>before.get(row.path)!==row.sha256).map(row=>row.path),removed=files.filter(row=>!after.has(row.path)).map(row=>row.path);
 const allowed=new Set(['mobile/app/(tabs)/index.tsx','mobile/app/acesso-18.tsx','mobile/app/sex-shop.tsx','mobile/components/product/ProductCard.tsx','mobile/lib/age-assurance.ts','mobile/eas.json','mobile/scripts/validate-masonry.cjs','mobile/scripts/verify-age-access-ui.cjs','mobile/scripts/verify-storefront-cascade.cjs']);
 assert(changed.every(name=>allowed.has(name)),'Unexpected native source difference: '+changed.filter(name=>!allowed.has(name)).join(', '));assert.equal(removed.length,0);
 fs.writeFileSync(path.join(out,'direct-eas-archive-inventory-54.json'),JSON.stringify({summary:previous,files},null,2));
 const report={at:new Date().toISOString(),previousBuild:'54',candidateBuild:current.summary.buildNumber,version:current.summary.version,previousSourceSha256:previous.sourceListSha256,candidateSourceSha256:current.summary.sourceListSha256,changed,removed,onlyReviewedChanges:true,previousArchiveVerified:true,projectCopyCreated:false,restrictedImagesIncluded:current.summary.restrictedImagesIncluded};
 fs.writeFileSync(path.join(qa,'storefront-native-archive-review.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}
main().catch(error=>{console.error(error.message);process.exitCode=2});
