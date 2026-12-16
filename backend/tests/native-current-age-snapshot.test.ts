import { beforeEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
const mocks=vi.hoisted(()=>{
  process.env.JWT_SECRET='unit-test-only-current-age-secret';
  return { user:vi.fn(),raw:vi.fn(),evidence:vi.fn() };
});
vi.mock('@/lib/supabase-auth',()=>({ isSupabaseAuthTransitionEnabled:()=>true,getSupabaseUser:mocks.user }));
vi.mock('@/lib/prisma',()=>({ prisma:{ $queryRaw:mocks.raw,ageVerification:{findUnique:mocks.evidence} } }));
import { getCustomerFromRequest } from '@/lib/auth';
import { appStoreHandler,hasReviewedAppStoreAccess } from '@/lib/distribution-context';
import { hasAdultEvidence } from '@/lib/adult-access';
const request=()=>new NextRequest('https://kabijoux.com.br/api/app-store/adult-catalog',{headers:{authorization:'Bearer controlled-provider-token','x-ka-reviewed-catalog':'reviewed-v1'}});
const age=()=>({status:'VERIFIED',verifiedAt:new Date(Date.now()-1000).toISOString(),validUntil:new Date(Date.now()+60000).toISOString(),revokedAt:null});
const customer=(evidence:unknown)=>({id:'current-owner',email:'fixture@example.invalid',name:'Fixture',age:evidence});
beforeEach(()=>{
  vi.clearAllMocks();
  mocks.user.mockResolvedValue({data:{user:{id:'00000000-0000-0000-0000-000000000001'}},error:null});
  mocks.raw.mockResolvedValue([customer(age())]);
});
it('reuses authenticated identity only inside the same request and keeps the evidence out of JSON',async()=>{
  const wrapped=appStoreHandler(async(req:NextRequest)=>Response.json({allowed:hasReviewedAppStoreAccess(),customer:await getCustomerFromRequest(req)}));
  const result=await wrapped(request()),body=await result.json();
  expect(body).toEqual({allowed:true,customer:{id:'current-owner',email:'fixture@example.invalid',name:'Fixture'}});
  expect(mocks.user).toHaveBeenCalledTimes(1);expect(mocks.raw).toHaveBeenCalledTimes(1);expect(mocks.evidence).not.toHaveBeenCalled();
  mocks.raw.mockResolvedValue([customer({...age(),revokedAt:new Date().toISOString()})]);
  const next=await wrapped(request());expect((await next.json()).allowed).toBe(false);
  expect(mocks.user).toHaveBeenCalledTimes(3); // wrapper and denied handler recheck
});
it.each([null,{...age(),status:'REVOKED'},{...age(),validUntil:new Date(Date.now()-1000).toISOString()}])('denies missing, revoked and expired current evidence: %j',async evidence=>{
  mocks.raw.mockResolvedValue([customer(evidence)]);
  const result=await appStoreHandler(async()=>Response.json({allowed:hasReviewedAppStoreAccess()}))(request());
  expect((await result.json()).allowed).toBe(false);
});
it('does not authorize a spoofed preference when the provider rejects the token',async()=>{
  mocks.user.mockResolvedValue({data:{user:null},error:Error('invalid fixture')});
  const result=await appStoreHandler(async()=>Response.json({allowed:hasReviewedAppStoreAccess()}))(request());
  expect((await result.json()).allowed).toBe(false);expect(mocks.raw).not.toHaveBeenCalled();
});
it('purchase evidence is read again and can revoke access after an authorized request snapshot',async()=>{
  mocks.evidence.mockResolvedValue({...age(),status:'REVOKED'});
  const result=await appStoreHandler(async()=>Response.json({snapshot:hasReviewedAppStoreAccess(),purchaseEvidence:await hasAdultEvidence('current-owner')}))(request());
  expect(await result.json()).toEqual({snapshot:true,purchaseEvidence:false});expect(mocks.evidence).toHaveBeenCalledTimes(1);
});
