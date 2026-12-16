// Separate explicit opt-in for the already authorized stock/price writes.
// No fabricated identity, new account, catalogue approval, media or ERP write.
import {afterAll,describe,expect,it,vi} from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const networkFetch=globalThis.fetch;
const state=vi.hoisted(()=>({db:null as any,env:{} as any}));
vi.mock('@/lib/prisma',async()=>{const {context}=await import('../scripts/adult-commercial-context.cjs');const c=context();state.db=c.db;state.env=c.env;return{prisma:c.db};});
afterAll(async()=>{await state.db?.$disconnect();});
describe.skipIf(process.env.KA_OFFICIAL_COMMERCE_SYNC!=='1')('authorized official ERP synchronization',()=>{
 it('updates only approved commercial balances/prices and preserves all photos, policies, proof and the main shop',async()=>{
  await import('@/lib/prisma');vi.stubGlobal('fetch',networkFetch);
  const {requireConfig}=await import('../scripts/lib/bling-oauth-client.cjs'),cfg=requireConfig(),key=JSON.parse(fs.readFileSync(path.resolve('.secrets/bling-runtime-key.json'),'utf8'));
  expect(key.project).toBe('sxohqngzypmxtmuulfoa');
  for(const[k,v]of Object.entries({DATABASE_URL:state.env.DATABASE_URL,BLING_CLIENT_ID:cfg.clientId,BLING_CLIENT_SECRET:cfg.clientSecret,BLING_TOKEN_ENCRYPTION_KEY:key.key}))vi.stubEnv(k,v as string);
  const digest=(v:any)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
  const snapshot=async()=>({
   main:await state.db.product.findMany({where:{categoryId:{not:'cat-sex-shop'}},orderBy:{id:'asc'}}),
   images:await state.db.productImage.findMany({orderBy:{id:'asc'}}),
   variations:await state.db.productVariation.findMany({orderBy:{id:'asc'}}),
   policy:await state.db.product.findMany({where:{categoryId:'cat-sex-shop'},orderBy:{id:'asc'},select:{id:true,distributionChannels:true,policyReviewStatus:true,appStoreStatus:true,playStoreStatus:true,contentClassification:true,purchaseMode:true,publicationStatus:true}}),
   age:await state.db.$queryRawUnsafe(`SELECT encode(sha256(convert_to(COALESCE(jsonb_agg(to_jsonb(t) ORDER BY "customerId")::text,''),'UTF8')),'hex') AS hash FROM public.age_verifications t`)
  });
  const before=await snapshot(),{syncApprovedAdultCommerce}=await import('@/lib/adult-commercial-sync');const start=performance.now(),result=await syncApprovedAdultCommerce(),ms=Math.round(performance.now()-start);const expected=before.policy.filter(p=>p.policyReviewStatus==='APPROVED'&&p.publicationStatus==='PUBLISHED'&&p.distributionChannels.includes('WEB_FULL')).length;expect(result).toMatchObject({scoped:expected,updated:expected,failed:0});const after=await snapshot();
  for(const k of Object.keys(before))expect(digest(after[k])).toBe(digest(before[k]));
  const report={at:new Date().toISOString(),officialProject:'sxohqngzypmxtmuulfoa',authorizedStockAndPriceWrites:true,erpWrites:false,existingOAuthUsed:true,cronSecretReadOrChanged:false,result,ms,mainStorePreserved:true,allImagesAndVariationsPreserved:true,allDistributionPoliciesPreserved:true,diditEvidencePreserved:true};
  fs.writeFileSync(path.resolve('../artifacts/home-adult-shortcut/commercial-286-sync-runtime.json'),JSON.stringify(report,null,2));
 },180000);
});
