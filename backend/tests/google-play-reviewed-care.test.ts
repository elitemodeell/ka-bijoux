import {beforeEach,describe,expect,it,vi} from 'vitest';
import {NextRequest} from 'next/server';
const m=vi.hoisted(()=>({customer:vi.fn(),age:vi.fn(),query:vi.fn()}));
vi.mock('@/lib/auth',()=>({getCustomerFromRequest:m.customer}));
vi.mock('@/lib/prisma',()=>({prisma:{$queryRaw:m.query,ageVerification:{findUnique:m.age}}}));
import {GET} from '../app/api/mobile/adult-catalog/route';
import {googlePlayHandler,appStoreHandler,mobileDistribution,hasReviewedNativeAccess} from '../lib/distribution-context';
import {googlePlayProductWhere,isGooglePlayEligibleRecord} from '../lib/google-play-distribution';
import {isPrivateNativePhoto,reviewedProductThumbnail} from '../../mobile/lib/product-media-policy';
const req=(headers:Record<string,string>={'authorization':'Bearer fixture','x-ka-reviewed-catalog':'reviewed-v1'})=>new NextRequest('https://kabijoux.com.br/api/mobile/adult-catalog?pageSize=12',{headers});
beforeEach(()=>{vi.clearAllMocks();m.customer.mockResolvedValue({id:'owner'});m.age.mockResolvedValue({status:'VERIFIED',verifiedAt:new Date(Date.now()-1000),validUntil:new Date(Date.now()+60000)});m.query.mockImplementation(async(q:any)=>String(q.sql).includes('WITH source AS MATERIALIZED')?[{page:{ids:[],products:[],total:0,categories:[]}}]:[{revision:'a'.repeat(64)}]);});
describe('independently reviewed Google personal care',()=>{
 it.each(['UNDERAGE','EXPIRED','REVOKED','PENDING'])('denies %s before querying a private catalogue',async status=>{m.age.mockResolvedValue({status});expect((await GET(req())).status).toBe(403);expect(m.query).not.toHaveBeenCalled();});
 it('does not treat a preference or spoofed channel as proof',async()=>{m.customer.mockResolvedValue(null);expect((await GET(req({'x-ka-reviewed-catalog':'reviewed-v1','x-ka-distribution':'APP_STORE'}))).status).toBe(403);expect(m.query).not.toHaveBeenCalled();});
 it('uses current Google product/category statuses and parameterized channel without a SKU quota',async()=>{
  expect((await GET(req())).status).toBe(200);const q=m.query.mock.calls.find(([q])=>String(q.sql).includes('WITH source AS MATERIALIZED'))![0];
  expect(q.sql).toContain('p."playStoreStatus"');expect(q.sql).not.toContain('p."appStoreStatus"');expect(q.values).toContain('GOOGLE_PLAY');expect(q.sql).toContain('::"DistributionChannel"=ANY');expect(q.sql).toContain('LIMIT');
 });
 it('keeps Apple permission independent of Google permission and proof request-scoped',async()=>{
  const p:any={active:true,publicationStatus:'PUBLISHED',purchaseMode:'SINGLE',contentClassification:'ADULT_PRODUCT',policyReviewStatus:'APPROVED',distributionChannels:['APP_STORE'],appStoreStatus:'PLAY_ALLOWED',playStoreStatus:'PLAY_BLOCKED'};
  await googlePlayHandler(async()=>{expect(hasReviewedNativeAccess()).toBe(true);expect(isGooglePlayEligibleRecord(p)).toBe(false);expect(JSON.stringify(googlePlayProductWhere())).toContain('GOOGLE_PLAY');})(req());
  await appStoreHandler(async()=>{expect(mobileDistribution()).toBe('APP_STORE');expect(isGooglePlayEligibleRecord(p)).toBe(true);})(req());expect(hasReviewedNativeAccess()).toBe(false);
 });
 it.each(['mobile','app-store'])('keeps %s private thumbnails in their own authenticated proxy',channel=>{
  const photo=`/api/${channel}/adult-media/owner~gallery~${'a'.repeat(64)}`;expect(isPrivateNativePhoto(photo)).toBe(true);expect(reviewedProductThumbnail('owner',photo,256)).toBe('https://kabijoux.com.br'+photo+'?w=256');expect(reviewedProductThumbnail('other',photo,256)).toBe(null);expect(isPrivateNativePhoto('https://foreign.invalid'+photo)).toBe(false);
 });
});
