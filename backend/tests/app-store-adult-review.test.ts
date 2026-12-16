import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
const m=vi.hoisted(()=>({admin:vi.fn(),find:vi.fn(),category:vi.fn(),update:vi.fn(),audit:vi.fn(),media:vi.fn()}));
vi.mock('@/lib/auth',()=>({requireAdminPermission:m.admin}));
vi.mock('@/lib/prisma',()=>({prisma:{$transaction:async(fn:any)=>fn({product:{findUnique:m.find,update:m.update},category:{findUnique:m.category,update:m.update},adminAuditLog:{create:m.audit}})}}));
vi.mock('@/lib/adult-commercial',()=>({adultReviewInclude:{images:true},productReviewFingerprint:()=> 'a'.repeat(64),categoryReviewFingerprint:()=> 'a'.repeat(64),privateReviewMedia:m.media}));
import {PATCH} from '../app/api/admin/app-store-distribution/route';
const evidence={fingerprint:'a'.repeat(64),nonExplicitPurpose:true,reviewedPackaging:true,manufacturerEvidence:'Supplier documentation reference verified',regulatoryEvidence:'Applicable regulatory documentation verified',imageRightsEvidence:'Original photo authorization reference verified'};
const body={entity:'PRODUCT',id:'p',action:'APPROVE',classification:'ADULT_PRODUCT',reviewedImages:true,reviewedDescription:true,notes:'Individually documented review of packaging and purpose.',adultReview:evidence};
const req=(data:any=body)=>new NextRequest('https://kabijoux.com.br/api/admin/app-store-distribution',{method:'PATCH',headers:{authorization:'Bearer admin','content-type':'application/json'},body:JSON.stringify(data)});
beforeEach(()=>{vi.clearAllMocks();m.admin.mockResolvedValue({id:'admin',email:'reviewer@example.test'});m.find.mockResolvedValue({id:'p',images:[],contentClassification:'ADULT_PRODUCT',policyReviewStatus:'REVIEW_REQUIRED',category:{slug:'sex-shop'},distributionChannels:['ADMIN']});m.update.mockResolvedValue({id:'p',appStoreStatus:'PLAY_ALLOWED'});m.media.mockResolvedValue(new Map([['p',{ready:true}]]))});
describe('internal distribution compatibility review, never automatic sale activation',()=>{
 it('records an independent Google decision without granting Apple distribution',async()=>{
  expect((await PATCH(req({...body,channel:'GOOGLE_PLAY'}))).status).toBe(200);
  const data=m.update.mock.calls[0][0].data;expect(data.distributionChannels).toEqual(['ADMIN','GOOGLE_PLAY']);expect(data.playStoreStatus).toBe('PLAY_ALLOWED');expect(data).not.toHaveProperty('appStoreStatus');
 });
 it('requires an authenticated reviewer',async()=>{m.admin.mockRejectedValue(new Error('denied'));expect((await PATCH(req())).status).toBe(403);expect(m.update).not.toHaveBeenCalled()});
 it('does not use generic review to approve restricted products',async()=>{expect((await PATCH(req({...body,classification:'GENERAL',adultReview:undefined}))).status).toBe(403);expect(m.update).not.toHaveBeenCalled()});
 it.each(['BLOCKED','explicit'])('preserves %s content restrictions',async mode=>{m.find.mockResolvedValue({id:'p',images:[],distributionChannels:['ADMIN'],contentClassification:mode==='explicit'?'SEXUALLY_EXPLICIT':'ADULT_PRODUCT',policyReviewStatus:mode==='BLOCKED'?'BLOCKED':'REVIEW_REQUIRED',category:{slug:'sex-shop'}});expect((await PATCH(req())).status).toBe(403);expect(m.update).not.toHaveBeenCalled()});
 it('does not invent universal supplier-document prerequisites for neutral products',async()=>{expect((await PATCH(req({...body,adultReview:{...evidence,manufacturerEvidence:undefined,regulatoryEvidence:undefined}}))).status).toBe(200)});
 it('still requires verified image provenance',async()=>{expect((await PATCH(req({...body,adultReview:{...evidence,imageRightsEvidence:''}}))).status).toBe(422);expect(m.update).not.toHaveBeenCalled()});
 it('rejects stale review or incomplete private media',async()=>{expect((await PATCH(req({...body,adultReview:{...evidence,fingerprint:'b'.repeat(64)}}))).status).toBe(409);m.media.mockResolvedValue(new Map([['p',{ready:false}]]));expect((await PATCH(req())).status).toBe(409);expect(m.update).not.toHaveBeenCalled()});
 it('records evidence without changing price, stock, publication or active status',async()=>{expect((await PATCH(req())).status).toBe(200);const data=m.update.mock.calls[0][0].data;expect(data).toMatchObject({distributionChannels:['ADMIN','APP_STORE'],appStoreStatus:'PLAY_ALLOWED'});for(const key of ['active','publicationStatus','stock','price','images','purchaseMode'])expect(data).not.toHaveProperty(key);expect(m.audit.mock.calls[0][0].data.metadata.adultReview).toEqual(evidence)});
});
