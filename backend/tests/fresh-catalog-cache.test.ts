import { beforeEach, describe, expect, it, vi } from 'vitest';
const db=vi.hoisted(()=>({$queryRaw:vi.fn()}));
vi.mock('@/lib/prisma',()=>({prisma:db}));
import { freshCatalogResponse } from '../lib/fresh-catalog-cache';
let sequence=0;
beforeEach(()=>{vi.clearAllMocks();db.$queryRaw.mockResolvedValue([{revision:(++sequence).toString(16).padStart(64,'0')}]);});
const request=(path='/home',tag?:string)=>new Request('https://test.invalid'+path,{headers:tag?{'If-None-Match':tag}:{}});
describe('catalogue cache with live revocation',()=>{
 it('reuses bytes, but still checks the database on every sequential request',async()=>{
  const load=vi.fn(async()=>Response.json({price:12,stock:3}));
  const a=await freshCatalogResponse(request(),load),b=await freshCatalogResponse(request(),load);
  expect(await a.json()).toEqual(await b.json());expect(load).toHaveBeenCalledTimes(1);expect(db.$queryRaw).toHaveBeenCalledTimes(2);
  expect(b.headers.get('Cache-Control')).toBe('private, no-store');
 });
 it('returns 304 only after a fresh policy snapshot',async()=>{
  const load=vi.fn(async()=>Response.json({product:'approved'})),a=await freshCatalogResponse(request(),load);
  const b=await freshCatalogResponse(request('/home',a.headers.get('etag')!),load);
  expect(b.status).toBe(304);expect(await b.text()).toBe('');expect(db.$queryRaw).toHaveBeenCalledTimes(2);
 });
 it('revocation invalidates both cached bytes and an old If-None-Match',async()=>{
  const load=vi.fn(async()=>Response.json({product:'approved'})),a=await freshCatalogResponse(request(),load);
  db.$queryRaw.mockResolvedValue([{revision:'f'.repeat(64)}]);load.mockImplementation(async()=>Response.json({error:'denied'},{status:404}));
  const b=await freshCatalogResponse(request('/home',a.headers.get('etag')!),load);
  expect(b.status).toBe(404);expect(b.headers.has('etag')).toBe(false);expect(await b.text()).not.toContain('approved');
 });
 it('never replays a successful payload during a database outage',async()=>{
  const load=vi.fn(async()=>Response.json({product:'approved'})),a=await freshCatalogResponse(request(),load);
  db.$queryRaw.mockRejectedValue(new Error('unavailable'));
  const b=await freshCatalogResponse(request('/home',a.headers.get('etag')!),load);
  expect(b.status).toBe(503);expect(await b.text()).not.toContain('approved');expect(load).toHaveBeenCalledTimes(1);
 });
 it('coalesces concurrent reads and loaders, without a stale TTL',async()=>{
  const load=vi.fn(async()=>Response.json({stock:1}));
  const rows=await Promise.all(Array.from({length:10},()=>freshCatalogResponse(request('/concurrent'),load)));
  expect(rows.every(r=>r.status===200)).toBe(true);expect(db.$queryRaw).toHaveBeenCalledTimes(1);expect(load).toHaveBeenCalledTimes(1);
  await freshCatalogResponse(request('/concurrent'),load);expect(db.$queryRaw).toHaveBeenCalledTimes(2);
 });
 it('refreshes prices and stock after a revision change',async()=>{
  const a=await freshCatalogResponse(request(),async()=>Response.json({price:10,stock:5}));
  db.$queryRaw.mockResolvedValue([{revision:'a'.repeat(64)}]);
  const b=await freshCatalogResponse(request(),async()=>Response.json({price:12,stock:0}));
  expect(await a.json()).toEqual({price:10,stock:5});expect(await b.json()).toEqual({price:12,stock:0});
 });
 it('separates routes, phases, pagination and legacy presentations',async()=>{
  const load=vi.fn(async()=>Response.json({ok:true}));
  for(const route of ['/home?phase=catalogue','/home?phase=social','/products?page=1','/products?page=2'])await freshCatalogResponse(request(route),load);
  expect(load).toHaveBeenCalledTimes(4);
 });
 it('preserves binary images exactly',async()=>{
  const body=new Uint8Array([0,255,128,64,200,1]),load=vi.fn(async()=>new Response(body,{headers:{'Content-Type':'image/webp'}}));
  await freshCatalogResponse(request('/binary'),load);const b=await freshCatalogResponse(request('/binary'),load);
  expect(new Uint8Array(await b.arrayBuffer())).toEqual(body);expect(b.headers.get('content-type')).toBe('image/webp');
 });
 it('does not cache failure responses or issue validators for them',async()=>{
  const load=vi.fn(async()=>new Response(null,{status:502}));
  const a=await freshCatalogResponse(request('/failure'),load),b=await freshCatalogResponse(request('/failure'),load);
  expect(a.status).toBe(502);expect(b.status).toBe(502);expect(a.headers.has('etag')).toBe(false);expect(load).toHaveBeenCalledTimes(2);
 });
});
