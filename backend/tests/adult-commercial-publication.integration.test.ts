// Opt-in read-only probes against the existing official catalogue. Authentication
// is controlled LOCALLY; no customer is impersonated and no proof is fabricated
// in production. No cart/order/customer/payment writes or fixture accounts.
import {afterAll,beforeAll,beforeEach,describe,expect,it,vi} from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {NextRequest} from 'next/server';
const s=vi.hoisted(()=>({db:null as any,env:{} as any,verified:true,queries:0}));
const networkFetch=globalThis.fetch;
vi.mock('@/lib/prisma',async()=>{
 const {context}=await import('../scripts/adult-commercial-context.cjs'),{PrismaClient}=await import('@prisma/client');
 const c=context();s.env=c.env;await c.db.$disconnect();
 const u=new URL(c.env.DATABASE_URL);u.searchParams.set('connection_limit','2');
 s.db=new PrismaClient({datasources:{db:{url:u.href}},log:[{emit:'event',level:'query'}]});
 s.db.$on('query',(e:any)=>{if(/^\s*(SELECT|WITH)\b/.test(e.query))s.queries++;});return{prisma:s.db};
});
vi.mock('@/lib/auth',()=>({getCustomerFromRequest:async()=>({id:'controlled-local-customer'}),requireAdmin:async()=>{throw Error('denied');},requireAdminPermission:async()=>{throw Error('denied');}}));
vi.mock('@/lib/adult-access',async original=>{const actual=await original<any>();return {...actual,
 adultCustomer:async()=>({id:'controlled-local-customer'}),hasAdultEvidence:async()=>s.verified,canReadAdult:async()=>s.verified,
 guardProduct:async(_req:any,p:any)=>s.verified&&await actual.approvedAdultProduct(p.id)?null:actual.adultDenied()};});
afterAll(async()=>{await s.db?.$disconnect();});
describe.skipIf(process.env.KA_OFFICIAL_READONLY_PROBE!=='1')('official adult commercial publication',()=>{
 const evidence:any={at:new Date().toISOString(),officialProject:'sxohqngzypmxtmuulfoa',readOnly:true,
   authenticationBoundary:'CONTROLLED_LOCAL_ONLY',customerImpersonated:false,physicalIPhoneTested:false,paymentCreated:false};
 let rows:any[]=[];
 beforeEach(()=>{s.verified=true;vi.stubGlobal('fetch',networkFetch);vi.stubEnv('ADULT_CATALOG_ENABLED','true');vi.stubEnv('ADULT_MEDIA_PRIVATE_READY','true');vi.stubEnv('SUPABASE_URL',s.env.SUPABASE_URL);vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY',s.env.SUPABASE_SERVICE_ROLE_KEY);});
 beforeAll(async()=>{
  await import('@/lib/prisma');
  vi.stubEnv('SUPABASE_URL',s.env.SUPABASE_URL);vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY',s.env.SUPABASE_SERVICE_ROLE_KEY);
  vi.stubEnv('ADULT_CATALOG_ENABLED','true');vi.stubEnv('ADULT_MEDIA_PRIVATE_READY','true');
  const {adultWebProductWhere}=await import('@/lib/adult-storefront');
  rows=await s.db.product.findMany({where:adultWebProductWhere(),include:{images:true,category:true,subcategory:true}});
  expect(rows.length).toBe(83);
 },60000);
 it('confirms every sellable SKU against live Bling using the existing payment stock guard',async()=>{
  const {requireConfig}=await import('../scripts/lib/bling-oauth-client.cjs');const config=requireConfig();
  const key=JSON.parse(fs.readFileSync(path.resolve('.secrets/bling-runtime-key.json'),'utf8'));
  expect(key.project).toBe('sxohqngzypmxtmuulfoa');
  for(const [k,v] of Object.entries({BLING_CLIENT_ID:config.clientId,BLING_CLIENT_SECRET:config.clientSecret,BLING_TOKEN_ENCRYPTION_KEY:key.key,DATABASE_URL:s.env.DATABASE_URL}))vi.stubEnv(k,v as string);
  const {verifyAdultInventoryBeforePayment}=await import('@/lib/adult-purchase-stock');
  for(let start=0;start<rows.length;start+=20){await verifyAdultInventoryBeforePayment(rows.slice(start,start+20).map(p=>({productId:p.id,quantity:1,unitPrice:Number(p.price)})));await new Promise(r=>setTimeout(r,400));}
  evidence.liveBlingPaymentGuard={products:rows.length,actualErpRead:true,paymentsCreated:0};
 },90000);
 it('returns all real web products through bounded pages, with approved private photographs',async()=>{
  const {GET}=await import('../app/api/products/route');
  const seen=new Set<string>(),durations=[];
  for(let page=1;page<=Math.ceil(rows.length/20);page++){
   const start=performance.now(),res=await GET(new NextRequest(`https://kabijoux.com.br/api/products?line=adult&pageSize=20&page=${page}`));
   expect(res.status).toBe(200);const b=await res.json();durations.push(Math.round(performance.now()-start));expect(b.data.total).toBe(rows.length);
   expect(b.data.products.length).toBeLessThanOrEqual(20);
   for(const p of b.data.products){expect(seen.has(p.id)).toBe(false);seen.add(p.id);expect(p.image).toMatch(/^\/api\/adult\/media\//);expect(p.stock).toBeGreaterThan(0);expect(p.price).toBe(Number(rows.find(r=>r.id===p.id).price));}
   expect(JSON.stringify(b)).not.toMatch(/orgbling|object\/public\/adult|AWSAccessKeyId|Signature=/i);
   expect(res.headers.get('cache-control')).toContain('no-store');
  }
  expect(seen.size).toBe(rows.length);evidence.web={count:seen.size,pageSize:20,durations,skus:rows.map(p=>p.sku)};
  s.verified=false;expect((await GET(new NextRequest('https://kabijoux.com.br/api/products?line=adult'))).status).toBe(403);s.verified=true;
 },120000);
 it('validates a real detail and purchase selection per subcategory without creating an order',async()=>{
  const {GET}=await import('../app/api/products/[id]/route'),{readDirectSelection}=await import('@/lib/checkout/direct-selection');
  const chosen=[...new Map(rows.map(p=>[p.subcategoryId,p])).values()],tested=[];
  for(const p of chosen){const response=await GET(new NextRequest('https://kabijoux.com.br/api/products/'+p.id),{params:Promise.resolve({id:p.id})});expect(response.status).toBe(200);const b=await response.json();expect(b.data.product.images.length).toBeGreaterThan(0);
   const selection=await readDirectSelection(s.db,{productId:p.id,quantity:1},'WEB_FULL');expect(selection.unitPrice).toBe(Number(p.price));expect(selection.selectedPhotoUrl).toMatch(/^\/api\/adult\/media\//);tested.push({sku:p.sku,subcategory:p.subcategory.slug,price:selection.unitPrice});
  }
  const settings=await s.db.storeSettings.findFirst();expect(settings.storePickupEnabled).toBe(true);
  const {calculateShipping}=await import('@/lib/shipping');const options=await calculateShipping('',[],settings);expect(options.some(o=>o.type==='RETIRADA'&&o.available&&o.price===0)).toBe(true);
  evidence.selectionAndCheckoutPreparation={tested,existingStorePickup:true,ordersCreated:0,paymentsCreated:0};
 },120000);
 it('protects approved bytes and rejects unapproved historical photographs, even for a verified boundary',async()=>{
  const {GET}=await import('../app/api/adult/media/[id]/route'),{createClient}=await import('@supabase/supabase-js');
  // Real Storage calls remain scoped to the same official private bucket.
  const {supabaseAdmin}=await import('@/lib/supabase');void createClient;void supabaseAdmin;
  const approval=await s.db.$queryRawUnsafe('SELECT product_id,approved_image_urls FROM ka_catalog_private.photo_publication_approvals WHERE revoked_at IS NULL');
  const p=rows[0],a=approval.find((a:any)=>a.product_id===p.id),id=a.approved_image_urls[0].slice('/api/adult/media/'.length);
  const request=()=>new NextRequest('https://kabijoux.com.br/api/adult/media/'+id);
  // Storage singleton reads existing process configuration; set before import.
  const response=await GET(request(),{params:Promise.resolve({id})});expect(response.status).toBe(200);expect(response.headers.get('cache-control')).toContain('no-store');expect((await response.arrayBuffer()).byteLength).toBeGreaterThan(100);
  const old=await s.db.adultMedia.findFirst({where:{productId:{in:rows.map(p=>p.id)},NOT:{id:{in:approval.flatMap((a:any)=>a.approved_image_urls.map((u:string)=>u.slice('/api/adult/media/'.length)))}}}});
  if(old)expect((await GET(request(),{params:Promise.resolve({id:old.id})})).status).toBe(403);
  s.verified=false;expect((await GET(request(),{params:Promise.resolve({id})})).status).toBe(403);s.verified=true;
  evidence.privatePhotos={approvedBytesRead:true,historicalUnapprovedDenied:Boolean(old),unverifiedDenied:true};
 },60000);
 it('keeps native pagination at one SQL and denies a revoked authorization before returning cached data',async()=>{
  const {appStoreHandler}=await import('@/lib/distribution-context'),{readNativeAdultPage,nativeAdultPageQuery}=await import('@/lib/native-adult-page');
  const {GET}=await import('../app/api/app-store/adult-catalog/route');
  const req=()=>new NextRequest('https://kabijoux.com.br/api/app-store/adult-catalog?pageSize=12',{headers:{authorization:'Bearer controlled-local-only','x-ka-reviewed-catalog':'reviewed-v1'}});
  const timings=[];let data:any;
  const handler=appStoreHandler(async()=>{s.queries=0;const start=performance.now();data=await readNativeAdultPage(new URLSearchParams({pageSize:'12'}));timings.push({ms:Math.round(performance.now()-start),queries:s.queries});expect(s.queries).toBe(1);return Response.json({ok:true});});
  for(let n=0;n<3;n++)await handler(req());expect(data.total).toBeGreaterThanOrEqual(2);expect(data.total).toBeLessThanOrEqual(8);
  const approved=(await GET(req()));expect(approved.status).toBe(200);expect((await approved.json()).data.products.length).toBe(data.total);
  s.verified=false;expect((await GET(req())).status).toBe(403);s.verified=true;
  const query=nativeAdultPageQuery(new URLSearchParams({pageSize:'12'}));const plan=await s.db.$queryRawUnsafe('EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) '+query.text,...query.values);
  evidence.native={count:data.total,timings,plan,revokedCachedRequestDenied:true};
  fs.writeFileSync(path.resolve('../artifacts/home-adult-shortcut/commercial-286-integration-evidence.json'),JSON.stringify(evidence,null,2));
 },90000);
});
