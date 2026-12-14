// Prepare a reviewed source manifest without logging in, uploading or copying
// the project. A future release must recheck the live alias/account first.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'artifacts/home-adult-shortcut');
const overlay=[
 'backend/app/(loja)/page.tsx','backend/app/(loja)/maioridade/page.tsx',
 'backend/app/(loja)/categoria/sex-shop/page.tsx','backend/app/(loja)/categoria/sex-shop/[subcategoria]/page.tsx',
 'backend/components/loja/AdultAccessGate.tsx','backend/components/loja/AdultStorefrontUnavailable.tsx',
 'backend/components/loja/MasonryProductGrid.tsx','backend/components/loja/ProductCard.tsx',
 'backend/components/loja/ProductListingPage.tsx','backend/lib/adult-page-access.ts','backend/lib/adult-storefront.ts',
 'backend/lib/adult-policy.ts','backend/lib/adult-access.ts','backend/lib/checkout/checkout-service.ts',
 'backend/app/api/products/route.ts','backend/app/api/products/[id]/route.ts','backend/app/api/cart/route.ts',
 'backend/app/api/adult/media/[id]/route.ts','backend/app/(loja)/produto/[slug]/page.tsx',
];
const read=name=>JSON.parse(fs.readFileSync(path.join(out,name),'utf8'));
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
function prepare(){
 const link=JSON.parse(fs.readFileSync(path.join(root,'.vercel/project.json'),'utf8'));
 assert.equal(link.projectId,'prj_WZUX6Kg54AnzPuwBHdWzoKyqaDKG');assert.equal(link.orgId,'team_9zGr0r3P83YZSymFbOArk88A');
 const base=read('didit-production-baseline-current.json'),prior=read('didit-production-source-plan.json'),release=read('didit-official-deployment.json');
 assert.equal(release.id,'dpl_5CecQVGjPQeVzX7kHRAWZ4mPrQCV');assert.equal(prior.baseline,base.deployment);assert.equal(release.baseline,base.deployment);
 const expected=new Map(base.files.map(f=>[f.path,f.sha256]));
 for(const row of [...prior.preservedFromProduction,...prior.overlay])expected.set(row.path,row.sha256);
 const originals=read('didit-production-preserved-files.json'),preserved=new Map(originals.files.map(f=>[f.path,f]));
 const allowed=new Set(overlay),files=new Map();
 for(const [name,digest]of expected){const original=preserved.get(name),bytes=original?Buffer.from(original.data,'base64'):fs.readFileSync(path.join(root,name));if(!allowed.has(name))assert.equal(sha(bytes),digest,'Unrelated source difference: '+name);files.set(name,bytes);}
 for(const name of overlay){assert(/^backend\/(?:app|components|lib)\//.test(name)&&/\.tsx?$/.test(name));files.set(name,fs.readFileSync(path.join(root,name)));}
 const report={at:new Date().toISOString(),preparedOffline:true,published:false,loginPerformed:false,credentialsChanged:false,projectId:link.projectId,orgId:link.orgId,projectName:link.projectName,teamSlug:'elite-modell-s-projects',expectedLiveBaseline:release.id,requiresLiveAliasAndAccountRecheck:true,requiresProductionFlagsReadback:true,adultFlagsChanged:false,supabaseLinkChanged:false,projectCopyCreated:false,unrelatedChangesIncluded:false,existingPublishedSources:expected.size,candidateFiles:files.size,overlay:overlay.map(name=>({path:name,previousSha256:expected.get(name)??null,sha256:sha(files.get(name))})),preservedOriginalSourceFiles:[...preserved.keys()],sourceFiles:[...files].map(([name,bytes])=>({path:name,sha256:sha(bytes),bytes:bytes.length}))};
 fs.writeFileSync(path.join(out,'storefront-production-source-plan.json'),JSON.stringify(report,null,2));return{files,report};
}
if(require.main===module)try{const {report:r}=prepare();console.log(JSON.stringify({preparedOffline:r.preparedOffline,published:r.published,existingSources:r.existingPublishedSources,candidateFiles:r.candidateFiles,reviewedOverlay:r.overlay.length,project:r.projectName,loginPerformed:false,projectCopyCreated:false}));}catch(e){console.error(e.message);process.exitCode=2}
module.exports={prepare,overlay};
