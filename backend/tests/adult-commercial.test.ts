import { beforeEach, describe, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
const db=vi.hoisted(()=>({product:{findMany:vi.fn(),findUniqueOrThrow:vi.fn(),count:vi.fn(),updateMany:vi.fn(),update:vi.fn()},category:{findMany:vi.fn(),update:vi.fn()},adultMedia:{findMany:vi.fn()},orderItem:{count:vi.fn()},adminAuditLog:{findMany:vi.fn(),create:vi.fn()},$transaction:vi.fn()}));
vi.mock("@/lib/prisma",()=>({prisma:db}));
vi.mock('@/lib/adult-gallery-approval',()=>({approvedAdultGalleryUrls:async()=>new Set(['/api/adult/media/private'])}));
import { adultVisualReviewNotes, categoryReviewFingerprint, decideAdultReview, productReviewFingerprint, reconcileAdultStock, stockReconciliation, technicalBlockers, validateStockProof } from "../lib/adult-commercial";
import { readAdultBlingStock } from "../lib/adult-bling-stock";
const url="https://sxohqngzypmxtmuulfoa.supabase.co/storage/v1/object/public/products/old.webp";
const product=(id="one"):any=>({id,sku:"3104000004708",blingId:"16665979397",name:"Produto cadastrado",description:"Descrição conferida",price:12,promotionalPrice:null,stock:3,active:true,publicationStatus:"PUBLISHED",contentClassification:"ADULT_PRODUCT",policyReviewStatus:"REVIEW_REQUIRED",purchaseMode:null,weight:.1,height:3,width:8,length:12,categoryId:"root",subcategoryId:"sub",category:{id:"root",slug:"sex-shop",active:true,policyReviewStatus:"BLOCKED"},subcategory:{id:"sub",slug:"sex-shop-geis-e-cremes",parentId:"root",active:true,policyReviewStatus:"BLOCKED"},images:[{url}],variations:[],updatedAt:new Date(0)});
const proof=(patch:any={})=>({sku:"3104000004708",blingId:"16665979397",price:12,stock:3,active:true,format:"S",observedAt:new Date().toISOString(),source:"authorized-connected-Bling",...patch});
const actor={id:"admin",email:"reviewer@example.test",role:"ADMIN"};
const decision=(p:any,patch:any={})=>({entity:"PRODUCT" as const,action:"APPROVE" as const,items:[{id:p.id,fingerprint:productReviewFingerprint(p)}],notes:"Conferi as fotos e o cadastro comercial deste produto.",reviewedImages:true,reviewedDescription:true,...patch});
beforeEach(()=>{
 db.$transaction.mockImplementation(async(fn:any)=>fn(db));db.product.findMany.mockResolvedValue([product()]);db.product.count.mockResolvedValue(0);db.product.updateMany.mockResolvedValue({count:1});db.product.update.mockResolvedValue({active:true,publicationStatus:'PUBLISHED'});db.orderItem.count.mockResolvedValue(0);
 (db as any).storeSettings={findFirst:vi.fn().mockResolvedValue({storePickupEnabled:true,mototaxiEnabled:true})};
 db.adultMedia.findMany.mockResolvedValue([{id:"private",productId:"one",bucket:"adult-products-private",sourceRetiredAt:new Date(),sourceHash:createHash("sha256").update(url).digest("hex")}]);
 db.product.findUniqueOrThrow.mockResolvedValue(product());
 db.adminAuditLog.findMany.mockResolvedValue([{resourceId:"one",metadata:{proof:proof()}}]);db.adminAuditLog.create.mockResolvedValue({});
});
describe("stock reconciliation from the official ERP",()=>{
 it('retires historical SKU prompts after the actual original/private gallery is approved',()=>{
  expect(adultVisualReviewNotes('3104000004694')).not.toHaveLength(0);
  expect(adultVisualReviewNotes('3104000004694',true)).toEqual([]);
 });
 it("links a missing ERP ID and mirrors the real balance without price or approval fields",()=>{
  expect(stockReconciliation({...product(),blingId:null,stock:10},proof({stock:0}),false)).toEqual({stock:0,blingId:"16665979397"});
 });
 it("does not restore stock consumed by local orders",()=>expect(stockReconciliation({...product(),stock:1},proof({stock:7}),true)).toEqual({stock:1,blingId:"16665979397"}));
 it('recognizes an evidenced replenishment without returning an already sold unit',()=>expect(stockReconciliation({...product(),stock:0},proof({stock:6}),true,Date.now(),1)).toEqual({stock:5,blingId:'16665979397'}));
 it.each([{stock:-1},{stock:1.5},{price:99},{blingId:"16665979999"},{format:"V"},{active:false},{observedAt:new Date(0).toISOString()}])("rejects untrusted/incompatible evidence %j",patch=>expect(()=>stockReconciliation(product(),proof(patch),false)).toThrow());
 it("rejects future, unknown-source and invalid SKU evidence",()=>{
  for(const patch of [{observedAt:new Date(Date.now()+60000).toISOString()},{source:"frontend"},{sku:"invented"}])expect(validateStockProof(proof(patch))).toBe(false);
 });
 it("records every real stock/link correction atomically with its source proof",async()=>{
  const results=await reconcileAdultStock([proof()],actor);expect(results).toHaveLength(1);
  expect(db.product.updateMany.mock.calls[0][0].data).toEqual({stock:3,blingId:"16665979397"});
  expect(db.adminAuditLog.create.mock.calls[0][0].data).toMatchObject({actorId:"admin",action:"ADULT_BLING_RECONCILED",metadata:{pricesChanged:false,approvalsChanged:false}});
 });
 it("stops on an ERP ID already linked to another product",async()=>{db.product.count.mockResolvedValue(1);await expect(reconcileAdultStock([proof()],actor)).rejects.toThrow();expect(db.product.updateMany).not.toHaveBeenCalled()});
 it("records the real publication hold imposed by the database rather than reactivating a product",async()=>{db.product.findUniqueOrThrow.mockResolvedValue({...product(),active:false,publicationStatus:"HIDDEN",distributionChannels:["ADMIN"],purchaseMode:"REVIEW"});const rows=await reconcileAdultStock([proof()],actor);expect(rows[0]).toMatchObject({active:false,publicationStatus:"HIDDEN"});expect(db.product.updateMany.mock.calls[0][0].data).not.toHaveProperty("active");expect(db.adminAuditLog.create.mock.calls[0][0].data.metadata.after.active).toBe(false)});
 it("rolls back unexpected price changes before claiming a successful reconciliation",async()=>{db.product.findUniqueOrThrow.mockResolvedValue({...product(),price:99});await expect(reconcileAdultStock([proof()],actor)).rejects.toThrow("alteração inesperada");expect(db.adminAuditLog.create).not.toHaveBeenCalled()});
 it("never fabricates a provider connection or accepts client stock when credentials are absent",async()=>{
  const request=vi.fn();await expect(readAdultBlingStock([product()],request,{})).rejects.toMatchObject({status:503});expect(request).not.toHaveBeenCalled();
 });
 it("matches SKU and ERP ID across both live read endpoints",async()=>{
  const request=vi.fn().mockResolvedValueOnce({ok:true,json:async()=>({data:[{id:16665979397,codigo:"3104000004708",preco:12,formato:"S",situacao:"A"}]})}).mockResolvedValueOnce({ok:true,json:async()=>({data:[{produto:{id:16665979397,codigo:"3104000004708"},saldoVirtualTotal:0}]})});
  const result=await readAdultBlingStock([product()],request,{BLING_ACCESS_TOKEN:"synthetic-test"});expect(result[0]).toMatchObject({stock:0,source:"official-backend-Bling"});expect(request.mock.calls.every(([,options])=>options.redirect==="error")).toBe(true);
 });
 it("uses the real virtual balance already supplied by the authorized product API without extra inventory scopes",async()=>{const request=vi.fn().mockResolvedValue({ok:true,json:async()=>({data:[{id:16665979397,codigo:"3104000004708",preco:12,formato:"S",situacao:"A",estoque:{saldoVirtualTotal:0}}]})});const result=await readAdultBlingStock([product()],request,{BLING_ACCESS_TOKEN:"synthetic-test"});expect(result[0].stock).toBe(0);expect(request).toHaveBeenCalledOnce()});
});
describe("explicit commercial approval",()=>{
 it("approves only the selected product and records the real administrator, leaving categories/flags unchanged",async()=>{
  const p=product();await decideAdultReview(decision(p),actor);
  expect(db.product.update.mock.calls[0][0]).toMatchObject({where:{id:"one"},data:{policyReviewStatus:"APPROVED",policyReviewedBy:"admin"}});
  expect(db.category.update).not.toHaveBeenCalled();expect(db.adminAuditLog.create.mock.calls[0][0].data).toMatchObject({actorId:"admin",action:"ADULT_WEB_APPROVE",metadata:{flagsChanged:false,appChannelsUnchanged:true}});
 });
 it.each([{stock:0},{price:99},{description:""},{subcategory:{active:true,parentId:"wrong"}}])("denies a technically invalid product %j",async patch=>{
  const p={...product(),...patch};db.product.findMany.mockResolvedValue([p]);await expect(decideAdultReview(decision(p),actor)).rejects.toThrow();expect(db.product.update).not.toHaveBeenCalled();
 });
 it('publishes a reviewed private draft without requiring publication beforehand',async()=>{const p={...product(),active:false,publicationStatus:'HIDDEN',purchaseMode:'REVIEW',weight:0,height:0,width:0,length:0};db.product.findMany.mockResolvedValue([p]);await decideAdultReview(decision(p),actor);expect(db.product.update.mock.calls[0][0].data).toMatchObject({active:true,publicationStatus:'PUBLISHED',purchaseMode:'SINGLE',distributionChannels:['WEB_FULL']});});
 it("does not let a stale frontend fingerprint authorize a changed photo or stock",async()=>{
  const p=product(),input=decision(p);db.product.findMany.mockResolvedValue([{...p,stock:2}]);await expect(decideAdultReview(input,actor)).rejects.toThrow("cadastro mudou");expect(db.product.update).not.toHaveBeenCalled();
 });
 it("does not interpret technical readiness as permission to remove a prior block",async()=>{
  const p={...product(),policyReviewStatus:"BLOCKED"};db.product.findMany.mockResolvedValue([p]);await expect(decideAdultReview(decision(p),actor)).rejects.toMatchObject({status:403});expect(db.product.update).not.toHaveBeenCalled();
 });
 it("cannot bypass an existing block by moving through REVIEW_REQUIRED",async()=>{const p={...product(),policyReviewStatus:"BLOCKED"};db.product.findMany.mockResolvedValue([p]);await expect(decideAdultReview(decision(p,{action:"REVIEW_REQUIRED"}),{...actor,role:"MANAGER"})).rejects.toMatchObject({status:403});expect(db.product.update).not.toHaveBeenCalled()});
 it("requires explicit detailed admin acknowledgement before removing a prior block",async()=>{
  const p={...product(),policyReviewStatus:"BLOCKED"};db.product.findMany.mockResolvedValue([p]);await decideAdultReview(decision(p,{acknowledgeBlocked:true,notes:"Conferi individualmente a foto, embalagem, descrição e documentação comercial; autorizo explicitamente a retirada deste bloqueio anterior somente para a web."}),actor);expect(db.product.update).toHaveBeenCalledOnce();
 });
 it("rejects an entire batch before any approval when one product has no stock",async()=>{
  const p=product(),other={...product("two"),stock:0};db.product.findMany.mockResolvedValue([p,other]);await expect(decideAdultReview(decision(p,{items:[{id:p.id,fingerprint:productReviewFingerprint(p)},{id:other.id,fingerprint:productReviewFingerprint(other)}]}),actor)).rejects.toThrow();expect(db.product.update).not.toHaveBeenCalled();expect(db.adminAuditLog.create).not.toHaveBeenCalled();
 });
 it("cannot approve categories that have no approved, technically eligible product",async()=>{
  const c={id:"root",name:"Sex Shop",slug:"sex-shop",parentId:null,active:true,policyReviewStatus:"REVIEW_REQUIRED"};db.category.findMany.mockResolvedValue([c]);db.product.findMany.mockResolvedValue([]);
  await expect(decideAdultReview({entity:"CATEGORY",action:"APPROVE",items:[{id:c.id,fingerprint:categoryReviewFingerprint(c)}],notes:"Conferi esta categoria comercial existente.",reviewedImages:true,reviewedDescription:true},actor)).rejects.toThrow("produto individualmente aprovado");expect(db.category.update).not.toHaveBeenCalled();
 });
 it("keeps technical readiness independent of pending category authorization",()=>expect(technicalBlockers(product(),proof(),true)).toEqual([]));
});
