import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks=vi.hoisted(()=>({findMany:vi.fn(),read:vi.fn(),proofs:vi.fn()}));
vi.mock("@/lib/prisma",()=>({prisma:{product:{findMany:mocks.findMany}}}));
vi.mock("@/lib/adult-bling-stock",()=>({readAdultBlingStock:mocks.read}));
vi.mock('@/lib/adult-commercial',()=>({stockProofs:mocks.proofs}));
import { verifyAdultInventoryBeforePayment } from "../lib/adult-purchase-stock";
const p={id:"one",sku:"3104000004708",blingId:"16665979397",price:12,promotionalPrice:null,stock:3};
const item={productId:"one",quantity:1,unitPrice:12};
beforeEach(()=>{mocks.proofs.mockResolvedValue(new Map());mocks.findMany.mockResolvedValue([p]);mocks.read.mockResolvedValue([{sku:p.sku,blingId:p.blingId,price:12,stock:3,active:true}])});
describe("live adult inventory at the payment boundary",()=>{
 it("does not require Bling for a general-only payment",async()=>{await verifyAdultInventoryBeforePayment([]);expect(mocks.read).not.toHaveBeenCalled()});
 it("permits a matching price and quantity only after querying the real-stock boundary",async()=>{await expect(verifyAdultInventoryBeforePayment([item])).resolves.toBeUndefined();expect(mocks.read).toHaveBeenCalledOnce()});
 it.each([0,1])("denies summed quantities beyond ERP balance %s",async stock=>{mocks.read.mockResolvedValue([{sku:p.sku,blingId:p.blingId,price:12,stock,active:true}]);await expect(verifyAdultInventoryBeforePayment([item,item])).rejects.toMatchObject({code:"INSUFFICIENT_STOCK"})});
 it("honors lower local stock after previous sales",async()=>{mocks.findMany.mockResolvedValue([{...p,stock:0}]);await expect(verifyAdultInventoryBeforePayment([item])).rejects.toMatchObject({code:"INSUFFICIENT_STOCK"})});
 it('accounts for independent ERP withdrawals when local sales already reduced the catalogue',async()=>{mocks.findMany.mockResolvedValue([{...p,stock:8}]);mocks.proofs.mockResolvedValue(new Map([[p.id,{sku:p.sku,blingId:p.blingId,source:'official-backend-Bling',stock:10}]]));mocks.read.mockResolvedValue([{sku:p.sku,blingId:p.blingId,price:12,stock:8,active:true}]);await expect(verifyAdultInventoryBeforePayment([{...item,quantity:7}])).rejects.toMatchObject({code:'INSUFFICIENT_STOCK'});await expect(verifyAdultInventoryBeforePayment([{...item,quantity:6}])).resolves.toBeUndefined();});
 it("fails closed on missing/expired credentials and service failure",async()=>{mocks.read.mockRejectedValue(new Error("offline"));await expect(verifyAdultInventoryBeforePayment([item])).rejects.toMatchObject({status:503,code:"ADULT_STOCK_UNAVAILABLE"})});
 it("rejects a changed ERP price even if the old price matches the stored order",async()=>{mocks.read.mockResolvedValue([{sku:p.sku,blingId:p.blingId,price:17,stock:3,active:true}]);await expect(verifyAdultInventoryBeforePayment([item])).rejects.toMatchObject({code:"CATALOG_PRICE_CHANGED"})});
 it("rejects a stale order price after a local price edit",async()=>{await expect(verifyAdultInventoryBeforePayment([{...item,unitPrice:.01}])).rejects.toMatchObject({code:"CATALOG_PRICE_CHANGED"})});
});
