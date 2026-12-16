import {beforeEach,describe,expect,it,vi} from 'vitest';
const m=vi.hoisted(()=>({db:{product:{findMany:vi.fn()},$transaction:vi.fn(),$executeRaw:vi.fn(),adminAuditLog:{createMany:vi.fn()}},read:vi.fn(),sync:vi.fn()}));
vi.mock('@/lib/prisma',()=>({prisma:m.db}));
vi.mock('@/lib/adult-commercial',()=>({stockProofs:async()=>new Map()}));
vi.mock('@/lib/adult-bling-stock',()=>({readAdultBlingStock:m.read}));
import {syncApprovedAdultCommerce} from '@/lib/adult-commercial-sync';
const p={id:'official',sku:'3104000004310',blingId:'16649309650',price:17,stock:1,active:true,updatedAt:new Date(0)};
const proof={sku:p.sku,blingId:p.blingId,price:17,stock:1,active:true,format:'S',source:'official-backend-Bling',observedAt:new Date().toISOString()};
beforeEach(()=>{m.db.product.findMany.mockResolvedValue([p]);m.read.mockResolvedValue([proof]);m.db.$transaction.mockImplementation(async fn=>fn(m.db));m.db.$executeRaw.mockResolvedValue(1);m.db.adminAuditLog.createMany.mockResolvedValue({count:1});});
describe('existing Bling commerce synchronization',()=>{
 it('selects only previously approved adult records and preserves actual negative stock/zero price',async()=>{
  m.read.mockResolvedValue([{...proof,stock:-2,price:0}]);expect(await syncApprovedAdultCommerce()).toMatchObject({updated:1,failed:0,approvalsChanged:false,photosChanged:false,erpWrites:false});
  expect(m.db.product.findMany.mock.calls[0][0].where).toMatchObject({category:{is:{slug:'sex-shop'}},policyReviewStatus:'APPROVED',publicationStatus:'PUBLISHED',distributionChannels:{has:'WEB_FULL'}});
  const sql=m.db.$executeRaw.mock.calls[0][0],data=JSON.parse(sql.values[0]);expect(data[0]).toMatchObject({stock:-2,price:0});expect(data[0]).not.toHaveProperty('images');expect(data[0]).not.toHaveProperty('distributionChannels');
 });
 it('rolls back a concurrent stock change instead of restoring locally consumed units',async()=>{
  m.db.$executeRaw.mockResolvedValue(0);expect(await syncApprovedAdultCommerce()).toMatchObject({updated:0,failed:1});expect(m.db.adminAuditLog.createMany).not.toHaveBeenCalled();
 });
 it('continues the lot when one ERP identity is unavailable',async()=>{
  const other={...p,id:'second',sku:'3104000004311'};m.db.product.findMany.mockResolvedValue([p,other]);m.read.mockRejectedValueOnce(Error('batch')).mockResolvedValueOnce([proof]).mockRejectedValueOnce(Error('missing second SKU'));
  expect(await syncApprovedAdultCommerce()).toMatchObject({updated:1,failed:1});expect(m.db.adminAuditLog.createMany).toHaveBeenCalledOnce();
 });
});
