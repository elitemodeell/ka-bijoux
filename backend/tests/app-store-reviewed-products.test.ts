import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const m=vi.hoisted(()=>({customer:vi.fn(),db:{$queryRaw:vi.fn(),ageVerification:{findUnique:vi.fn()},product:{findMany:vi.fn(),findFirst:vi.fn()}},erp:vi.fn()}));
vi.mock('@/lib/prisma',()=>({prisma:m.db}));
vi.mock('@/lib/adult-gallery-approval',()=>({approvedAdultGalleryUrls:async()=>new Set([`/api/adult/media/p~gallery~${'a'.repeat(64)}`])}));
vi.mock('@/lib/adult-commercial',()=>({stockProofs:async()=>new Map([['p',{sku:'3104000004310',blingId:'123456789',price:22,stock:2,active:true,format:'S',source:'official-backend-Bling'}]])}));
vi.mock('@/lib/auth',()=>({getCustomerFromRequest:m.customer}));
vi.mock('@/lib/bling-catalog',()=>({findBlingProductForSource:m.erp,getBlingCatalogProducts:()=>[m.erp()].filter(Boolean)}));
vi.mock('@/lib/catalog-card-metrics',()=>({catalogCardMetrics:async()=>new Map()}));
vi.mock('@/lib/linked-catalog-options',()=>({linkedCatalogOptions:async()=>[]}));
import {GET as catalogue} from '../app/api/app-store/adult-catalog/route';
import {GET as detail} from '../app/api/app-store/products/[id]/route';
const photo=`/api/adult/media/p~gallery~${'a'.repeat(64)}`;
const fixture={id:'p',sku:'3104000004310',blingId:'123456789',name:'Desodorante Íntimo Doce Paixão',slug:'fixture-reviewed-product',price:22,promotionalPrice:null,stock:2,purchaseMode:null,sharedVariationStock:false,contentClassification:'ADULT_PRODUCT',categoryId:'c',category:{name:'Sex Shop',slug:'sex-shop'},subcategory:null,images:[{url:photo}],variations:[]};
const req=(path='/adult-catalog?page=1&pageSize=12')=>new NextRequest('https://kabijoux.com.br/api/app-store'+path,{headers:{authorization:'Bearer fixture','x-ka-reviewed-catalog':'reviewed-v1'}});
let revision=0;
beforeEach(()=>{vi.clearAllMocks();m.db.$queryRaw.mockImplementation(async(query)=>String(query?.sql??'').includes('WITH source AS MATERIALIZED')?[{page:{ids:['p'],products:[fixture],total:1,categories:[]}}]:[{revision:(++revision).toString(16).padStart(64,'0')}]);m.customer.mockResolvedValue({id:'owner'});m.db.ageVerification.findUnique.mockResolvedValue({status:'VERIFIED',verifiedAt:new Date(Date.now()-1000),validUntil:new Date(Date.now()+60000)});m.erp.mockResolvedValue(undefined);m.erp.mockReturnValue({sku:fixture.sku,active:true,price:22,stock:2});m.db.product.findMany.mockResolvedValue([fixture]);m.db.product.findFirst.mockResolvedValue(fixture)});
describe('actual iOS catalogue/detail handlers with controlled approved records',()=>{
 it('returns sale-ready cards and authenticated proxy photos after proof',async()=>{
  const response=await catalogue(req());expect(response.status).toBe(200);const body=await response.json();
  expect(body.data.products).toHaveLength(1);expect(body.data.products[0]).toMatchObject({id:'p',price:22,stock:2,images:[{url:photo.replace('/api/adult/','/api/app-store/adult-')}]});
  expect(JSON.stringify(body)).not.toContain('policyReviewStatus');expect(response.headers.get('cache-control')).toContain('no-store');
  expect(m.db.product.findMany).not.toHaveBeenCalled();
  const query=m.db.$queryRaw.mock.calls.find(([q])=>String(q.sql??'').includes('WITH source AS MATERIALIZED'))?.[0];
  expect(query.sql).toContain('LIMIT');expect(query.sql).toContain("p.\"appStoreStatus\"='PLAY_ALLOWED'");expect(query.sql).toContain("p.\"policyReviewStatus\"='APPROVED'");
 });
 it('returns the same selection in product details without public media URLs',async()=>{
  const response=await detail(req('/products/p'),{params:Promise.resolve({id:'p'})});expect(response.status).toBe(200);const body=await response.json();expect(body.data.product.id).toBe('p');expect(body.data.product.images[0].url).toContain('/api/app-store/adult-media/');
 });
 it('does not restore an item rejected by the authoritative SQL selection',async()=>{
  m.db.$queryRaw.mockImplementation(async(q)=>String(q?.sql??'').includes('WITH source AS MATERIALIZED')?[{page:{ids:[],products:[],total:0,categories:[]}}]:[{revision:(++revision).toString(16).padStart(64,'0')}]);
  expect((await (await catalogue(req())).json()).data.products).toHaveLength(0);
 });
 it('requires proof before querying any product',async()=>{m.db.ageVerification.findUnique.mockResolvedValue({status:'REVOKED'});expect((await catalogue(req())).status).toBe(403);expect(m.db.product.findMany).not.toHaveBeenCalled()});
 it('keeps a withdrawn item absent from details',async()=>{m.db.product.findFirst.mockResolvedValue(null);expect((await detail(req('/products/p'),{params:Promise.resolve({id:'p'})})).status).toBe(404)});
});
