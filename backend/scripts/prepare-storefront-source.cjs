// Prepare a reviewed source manifest without logging in, uploading or copying
// the project. A future release must recheck the live alias/account first.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'artifacts/home-adult-shortcut');
const overlay=[
 'backend/app/(loja)/privacidade/page.tsx',
 "backend/lib/native-adult-media-route.ts","backend/app/api/mobile/adult-catalog/route.ts","backend/app/api/mobile/adult-media/[id]/route.ts","backend/app/api/mobile/cart/route.ts","backend/app/api/mobile/cart/[itemId]/route.ts","backend/app/api/mobile/favorites/route.ts","backend/app/api/mobile/favorites/[id]/route.ts","backend/app/api/mobile/shipping/estimate/route.ts","backend/app/api/mobile/shipping/calculate/route.ts","backend/app/api/mobile/orders/route.ts","backend/app/api/mobile/orders/[id]/route.ts",
 'backend/tsconfig.json',
 'backend/lib/adult-media.ts','backend/lib/adult-gallery-approval.ts','backend/app/api/app-store/readiness/route.ts',
 'backend/lib/adult-database-sale.ts',
 'backend/lib/adult-inventory-balance.ts',
 'backend/lib/adult-commercial-sync.ts','backend/app/api/cron/adult-commercial/route.ts','backend/vercel.json',
 'backend/lib/auth.ts','backend/lib/native-private-thumbnail.ts','backend/lib/home-sections.ts','backend/lib/native-adult-page.ts',
 'backend/app/api/mobile/home/route.ts','backend/app/api/app-store/home/route.ts','backend/app/api/age-verification/status/route.ts',
 'backend/lib/distribution-context.ts','backend/lib/app-store-private-media.ts','backend/lib/fresh-catalog-cache.ts',
 'backend/lib/google-play-distribution.ts','backend/lib/google-play-cart.ts','backend/lib/checkout/direct-selection.ts',
 'backend/app/api/mobile/products/route.ts','backend/app/api/mobile/products/[id]/route.ts','backend/app/api/orders/route.ts',
 'backend/app/api/admin/app-store-distribution/route.ts','backend/app/api/app-store/adult-catalog/route.ts','backend/app/api/app-store/adult-media/[id]/route.ts',
 'backend/app/(loja)/page.tsx','backend/app/(loja)/maioridade/page.tsx',
 'backend/app/(loja)/categoria/sex-shop/page.tsx','backend/app/(loja)/categoria/sex-shop/[subcategoria]/page.tsx',
 'backend/components/loja/AdultAccessGate.tsx','backend/components/loja/AdultStorefrontUnavailable.tsx',
 'backend/components/loja/MasonryProductGrid.tsx','backend/components/loja/ProductCard.tsx',
 'backend/components/loja/ProductListingPage.tsx','backend/lib/adult-page-access.ts','backend/lib/adult-storefront.ts',
 'backend/lib/adult-policy.ts','backend/lib/adult-access.ts','backend/lib/checkout/checkout-service.ts',
 'backend/app/api/products/route.ts','backend/app/api/products/[id]/route.ts','backend/app/api/cart/route.ts',
 'backend/app/api/adult/media/[id]/route.ts','backend/app/(loja)/produto/[slug]/page.tsx',
 'backend/lib/adult-commercial.ts','backend/lib/adult-bling-stock.ts','backend/lib/adult-purchase-stock.ts',
 'backend/lib/bling-oauth.ts',
 'backend/app/api/admin/adult-commercial/route.ts','backend/app/api/admin/adult-commercial/stock/route.ts',
 'backend/app/admin/produtos/revisao-18/page.tsx','backend/lib/admin-permissions.ts','backend/components/admin/admin-navigation.ts',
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
 let currentRelease=release.id;
 const promotionFile=path.join(out,'storefront-production-promotion.json'),publishedFile=path.join(out,'storefront-published-source.json');
 if(fs.existsSync(promotionFile)){
  const promotion=read('storefront-production-promotion.json');assert.equal(promotion.project,link.projectId);assert.equal(promotion.published,true);assert.equal(promotion.candidateChecksPassed,true);
  if(promotion.environmentChanged||promotion.adultFlagsChanged){assert.equal(promotion.webCommercial,true);assert.deepEqual(promotion.environmentChangedKeys,['ADULT_CATALOG_ENABLED','ADULT_MEDIA_PRIVATE_READY']);assert.equal(promotion.currentAgeAndPrivateMediaPreserved,true);}else{assert.equal(promotion.environmentChanged,false);assert.equal(promotion.adultFlagsChanged,false);}
  let published=fs.existsSync(publishedFile)?read('storefront-published-source.json'):read('storefront-production-source-plan.json');
  assert.equal(published.published,true);assert.equal(published.publishedDeployment,promotion.deployment);assert.equal(sha(JSON.stringify(published.sourceFiles)),promotion.manifestSha256);
  if(!fs.existsSync(publishedFile))fs.writeFileSync(publishedFile,JSON.stringify(published,null,2));
  expected.clear();for(const row of published.sourceFiles)expected.set(row.path,row.sha256);currentRelease=promotion.deployment;
 }
 const originals=read('didit-production-preserved-files.json'),preserved=new Map(originals.files.map(f=>[f.path,f]));
 const allowed=new Set(overlay),files=new Map();
 for(const [name,digest]of expected){const original=preserved.get(name),bytes=original?Buffer.from(original.data,'base64'):fs.readFileSync(path.join(root,name));if(!allowed.has(name))assert.equal(sha(bytes),digest,'Unrelated source difference: '+name);files.set(name,bytes);}
 for(const name of overlay){assert(['backend/tsconfig.json','backend/vercel.json'].includes(name)||/^backend\/(?:app|components|lib)\//.test(name)&&/\.tsx?$/.test(name));files.set(name,fs.readFileSync(path.join(root,name)));}
 const report={at:new Date().toISOString(),preparedOffline:true,published:false,loginPerformed:false,credentialsChanged:false,projectId:link.projectId,orgId:link.orgId,projectName:link.projectName,teamSlug:'elite-modell-s-projects',expectedLiveBaseline:currentRelease,diditBaseline:release.id,requiresLiveAliasAndAccountRecheck:true,requiresProductionFlagsReadback:true,adultFlagsChanged:false,supabaseLinkChanged:false,projectCopyCreated:false,unrelatedChangesIncluded:false,existingPublishedSources:expected.size,candidateFiles:files.size,overlay:overlay.map(name=>({path:name,previousSha256:expected.get(name)??null,sha256:sha(files.get(name))})),preservedOriginalSourceFiles:[...preserved.keys()],sourceFiles:[...files].map(([name,bytes])=>({path:name,sha256:sha(bytes),bytes:bytes.length}))};
 fs.writeFileSync(path.join(out,'storefront-production-source-plan.json'),JSON.stringify(report,null,2));return{files,report};
}
if(require.main===module)try{const {report:r}=prepare();console.log(JSON.stringify({preparedOffline:r.preparedOffline,published:r.published,existingSources:r.existingPublishedSources,candidateFiles:r.candidateFiles,reviewedOverlay:r.overlay.length,project:r.projectName,loginPerformed:false,projectCopyCreated:false}));}catch(e){console.error(e.message);process.exitCode=2}
module.exports={prepare,overlay};
