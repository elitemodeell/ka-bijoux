// Explicit opt-in, read-only probe of official records through real handlers.
// Only the authenticated/age-verified identity boundary is a controlled fixture;
// this is not evidence of a physical iPhone session or a completed payment.
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
const state = vi.hoisted(() => ({ authorized: true, db: null as any }));
const nativeFetch = globalThis.fetch;
vi.mock('@/lib/prisma', async () => {
  const { context } = await import('../scripts/adult-commercial-context.cjs');
  const c = context(); state.db = c.db;
  for (const key of ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']) process.env[key] = c.env[key];
  return { prisma: c.db };
});
vi.mock('@/lib/auth', () => ({
  getCustomerFromRequest: async () => state.authorized ? { id: 'controlled-readonly-proof-fixture' } : null,
  requireCustomer: async () => ({ id: 'controlled-readonly-proof-fixture' }),
}));
vi.mock('@/lib/adult-access', async original => ({
  ...await original<any>(),
  adultCustomer: async () => state.authorized ? { id: 'controlled-readonly-proof-fixture' } : null,
  hasAdultEvidence: async () => state.authorized,
}));
beforeEach(() => { state.authorized = true; vi.stubGlobal('fetch', nativeFetch); });
afterAll(async () => { await state.db?.$disconnect(); });
const req = (url: string, body?: unknown) => new NextRequest('https://kabijoux.com.br/api/app-store' + url, {
  method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer controlled-local-fixture', 'x-ka-reviewed-catalog': 'reviewed-v1', ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}),
});
describe.skipIf(process.env.KA_OFFICIAL_READONLY_PROBE !== '1')('official iOS hygiene records, controlled authorization, no writes', () => {
  it('serves the initial public shelf with current general product policies and commercial values', async () => {
    const { GET } = await import('../app/api/app-store/home/route');
    const started = performance.now();
    const response = await GET(req('/home?phase=initial'));
    const ms = Math.round(performance.now()-started);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data.catalogPhase).toBe('initial');
    expect(body.data.categories).toEqual([]);
    const products = body.data.sections.flatMap((s: any) => s.products);
    expect(products).toHaveLength(8);
    const records = await state.db.product.findMany({ where: { id: { in: products.map((p: any) => p.id) } }, include: { category: true, subcategory: true } });
    for (const product of products) {
      const record = records.find((r: any) => r.id === product.id);
      expect(record).toBeTruthy(); expect(product.price).toBe(Number(record.price));
      for (const item of [record,record.category,record.subcategory].filter(Boolean)) {
        expect(item.active).toBe(true); expect(item.distributionChannels).toContain('APP_STORE');
        expect(item.appStoreStatus).toBe('PLAY_ALLOWED'); expect(item.policyReviewStatus).toBe('APPROVED');
        expect(['GENERAL','LINGERIE_NEUTRAL']).toContain(item.contentClassification);
      }
      expect(product.images.length).toBe(1);
      expect(product.images[0].url).not.toContain('/adult');
    }
    fs.writeFileSync(path.resolve('../artifacts/home-adult-shortcut/initial-public-shelf-handler-evidence.json'),JSON.stringify({ at:new Date().toISOString(), realOfficialDatabase:true, products:products.map((p: any)=>p.id),ms,writes:false,physicalIPhoneTested:false },null,2));
  },30000);
  it('serves both actual products, categories, details, private thumbnails and direct checkout selection', async () => {
    const { GET: catalogue } = await import('../app/api/app-store/adult-catalog/route');
    const { GET: detail } = await import('../app/api/app-store/products/[id]/route');
    const { GET: media } = await import('../app/api/app-store/adult-media/[id]/route');
    const { GET: categories } = await import('../app/api/app-store/categories/route');
    const { POST: cart } = await import('../app/api/app-store/cart/route');
    const catalogueStarted = performance.now();
    const response = await catalogue(req('/adult-catalog?page=1&pageSize=12'));
    const catalogueMs = Math.round(performance.now() - catalogueStarted);
    expect(response.status).toBe(200);
    const body = await response.json(), products = body.data.products;
    const warmStarted = performance.now();
    const warmResponse = await catalogue(req('/adult-catalog?page=1&pageSize=12'));
    const warmCatalogueMs = Math.round(performance.now() - warmStarted);
    expect(warmResponse.status).toBe(200);
    expect((await warmResponse.json()).data.products.map((p: any) => p.id)).toEqual(products.map((p: any) => p.id));
    expect(products.map((p: any) => p.sku).sort()).toEqual(['3104000004310', '3104000004311']);
    const categoryResponse = await categories(req('/categories'));
    expect(categoryResponse.status).toBe(200);
    const c = (await categoryResponse.json()).data.find((c: any) => c.id === 'cat-sex-shop');
    expect(c.mobileProductCount).toBe(2);
    expect(c.children.find((s: any) => s.id === 'sub-desodorantes').mobileProductCount).toBe(2);
    const evidence = [];
    for (const p of products) {
      expect(p.price).toBe(17); expect(p.stock).toBe(1); expect(p.purchaseReviewRequired).toBe(false);
      const d = await detail(req('/products/' + p.id), { params: Promise.resolve({ id: p.id }) });
      expect(d.status).toBe(200); const product = (await d.json()).data.product;
      expect(product.id).toBe(p.id); expect(product.variations).toHaveLength(0);
      const url = product.images[0].url;
      expect(url).toContain('/api/app-store/adult-media/' + p.id + '~');
      const id = url.split('/').at(-1);
      const photoStarted = performance.now();
      const photo = await media(req('/adult-media/' + id + '?w=256'), { params: Promise.resolve({ id }) });
      const photoMs = Math.round(performance.now() - photoStarted);
      expect(photo.status).toBe(200); expect(photo.headers.get('content-type')).toBe('image/webp');
      const bytes = (await photo.arrayBuffer()).byteLength;
      const warmPhotoStarted = performance.now();
      const warmPhoto = await media(req('/adult-media/' + id + '?w=256'), { params: Promise.resolve({ id }) });
      const warmPhotoMs = Math.round(performance.now() - warmPhotoStarted);
      expect(warmPhoto.status).toBe(200);
      expect((await warmPhoto.arrayBuffer()).byteLength).toBe(bytes);
      expect(bytes).toBeGreaterThan(100); expect(bytes).toBeLessThan(100000);
      const direct = await cart(req('/cart', { productId: p.id, quantity: 1, mode: 'DIRECT', selectedPhotoUrl: url }));
      expect(direct.status).toBe(200);
      evidence.push({ id: p.id, sku: p.sku, name: p.name, price: p.price, stock: p.stock, detailStatus: d.status, imageStatus: photo.status, photoMs, warmPhotoMs, thumbnailBytes: bytes, directSelectionStatus: direct.status, variations: 0 });
    }
    const report = { at: new Date().toISOString(), officialDatabase: 'sxohqngzypmxtmuulfoa', realCatalogueAndPrivateStorage: true, authorizationBoundary: 'CONTROLLED_LOCAL_FIXTURE', physicalIPhoneTested: false, catalogueMs, warmCatalogueMs, catalogueCategories: body.data.categories, customerImpersonated: false, writes: false, paymentCreated: false, products: evidence, cards: products, category: { name: c.name, count: c.mobileProductCount, children: c.children.map((s: any) => ({ name: s.name, count: s.mobileProductCount })) } };
    fs.writeFileSync(path.resolve('../artifacts/home-adult-shortcut/ios-official-hygiene-handler-evidence.json'), JSON.stringify(report, null, 2));
  }, 60000);
  it('denies access without verified identity before reading the catalogue', async () => {
    state.authorized = false;
    const { GET } = await import('../app/api/app-store/adult-catalog/route');
    expect((await GET(req('/adult-catalog'))).status).toBe(403);
  });
});
