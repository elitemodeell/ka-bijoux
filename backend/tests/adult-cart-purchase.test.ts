import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const mocks=vi.hoisted(()=>({db:{cart:{upsert:vi.fn(),findUnique:vi.fn()},product:{findFirst:vi.fn()},ageVerification:{findUnique:vi.fn()},$transaction:vi.fn()},tx:{product:{findFirst:vi.fn()},cartItem:{findMany:vi.fn(),aggregate:vi.fn(),create:vi.fn()},$queryRaw:vi.fn()}}));
vi.mock("@/lib/prisma",()=>({prisma:mocks.db}));
vi.mock('@/lib/adult-gallery-approval',()=>({approvedAdultGalleryUrls:async()=>new Set([`/api/adult/media/product~gallery~${'a'.repeat(64)}`])}));
vi.mock("@/lib/auth",()=>({requireCustomer:async()=>({id:"customer"}),getCustomerFromRequest:async()=>({id:"customer"})}));
import { POST,GET } from "../app/api/cart/route";

describe("existing web cart with verified age and reviewed products",()=>{
 const product={id:"product",name:"Produto autorizado de teste",sku:"3104000004708",price:12,promotionalPrice:null,stock:2,active:true,sharedVariationStock:false,purchaseMode:null,category:{name:"Sex Shop",slug:"sex-shop"},subcategory:null,variations:[],images:[{url:`/api/adult/media/product~gallery~${"a".repeat(64)}`}],contentClassification:"ADULT_PRODUCT"};
 let cart:any;
 const req=(quantity=1)=>new NextRequest("https://kabijoux.com.br/api/cart",{method:"POST",headers:{authorization:"Bearer synthetic",'content-type':'application/json'},body:JSON.stringify({productId:product.id,quantity,unitPrice:0.01})});
 beforeEach(()=>{
  vi.stubEnv("ADULT_CATALOG_ENABLED","true");vi.stubEnv("ADULT_MEDIA_PRIVATE_READY","true");
  cart={id:"cart",customerId:"customer",items:[]};
  mocks.db.ageVerification.findUnique.mockResolvedValue({status:"VERIFIED",verifiedAt:new Date(Date.now()-1000),validUntil:new Date(Date.now()+60_000)});
  mocks.db.product.findFirst.mockResolvedValue({id:product.id});mocks.tx.product.findFirst.mockResolvedValue(product);
  mocks.db.cart.upsert.mockImplementation(async()=>cart);mocks.db.cart.findUnique.mockImplementation(async()=>cart);
  mocks.tx.cartItem.findMany.mockResolvedValue([]);mocks.tx.cartItem.aggregate.mockResolvedValue({_sum:{quantity:0}});mocks.tx.$queryRaw.mockResolvedValue([]);
  mocks.tx.cartItem.create.mockImplementation(async({data}:any)=>{cart.items.push({...data,id:"item",product,variation:null});return cart.items[0]});
  mocks.db.$transaction.mockImplementation(async(fn:any)=>fn(mocks.tx));
 });
 it("adds the allowed SKU with server price and private media, then hides it immediately after withdrawal",async()=>{
  const response=await POST(req());expect(response.status).toBe(200);const body=await response.json();
  expect(body.data.items).toHaveLength(1);expect(body.data.items[0].unitPrice).toBe(12);expect(body.data.total).toBe(12);expect(body.data.items[0].product.images[0].url).toMatch(/^\/api\/adult\/media\//);
  mocks.db.product.findFirst.mockResolvedValue(null);
  const hidden=await GET(req());const payload=await hidden.json();expect(payload.data.items).toHaveLength(0);expect(payload.data.restrictedItemCount).toBe(1);expect(payload.data.total).toBe(0);
 });
 it.each(["PENDING","EXPIRED","REVOKED","UNDERAGE"])("denies %s evidence before creating a line",async status=>{
  mocks.db.ageVerification.findUnique.mockResolvedValue({status});expect((await POST(req())).status).toBe(403);expect(mocks.tx.cartItem.create).not.toHaveBeenCalled();
 });
 it("denies a pending product even with valid documentary proof",async()=>{
  mocks.db.product.findFirst.mockResolvedValue(null);expect((await POST(req())).status).toBe(403);expect(mocks.tx.cartItem.create).not.toHaveBeenCalled();
 });
 it("preserves the original stock limit for an approved customer/product",async()=>{
  expect((await POST(req(3))).status).toBe(409);expect(mocks.tx.cartItem.create).not.toHaveBeenCalled();
 });
});
