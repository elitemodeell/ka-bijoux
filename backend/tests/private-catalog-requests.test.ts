import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {clearPrivateCatalog,fetchPrivateCatalog,privateCacheDiagnostics,privateCatalogKey,readPrivateCatalog} from '../../mobile/lib/private-catalog-cache';
beforeEach(()=>clearPrivateCatalog());afterEach(()=>{clearPrivateCatalog();vi.useRealTimers();});
const gate=()=>{let resolve!:(value:any)=>void;const promise=new Promise<any>(r=>{resolve=r;});return {promise,resolve};};
describe('private query lifecycle',()=>{
  it('joins concurrent navigation/prefetch and makes one HTTP request',async()=>{
    const g=gate(),load=vi.fn((_signal:AbortSignal)=>g.promise);
    const a=fetchPrivateCatalog('owner','token','page=1',load),b=fetchPrivateCatalog('owner','token','page=1',load);
    expect(load).toHaveBeenCalledTimes(1);expect(privateCacheDiagnostics().consumers).toBe(2);
    g.resolve({status:200,body:{products:[{id:'allowed'}]},etag:'rev1'});
    expect((await a).body).toBe((await b).body);expect(privateCacheDiagnostics().inFlight).toBe(0);
    await fetchPrivateCatalog('owner','token','page=1',load,undefined,true);expect(load).toHaveBeenCalledTimes(1);
  });
  it('one cancelled consumer does not cancel another; detaches listeners',async()=>{
    const g=gate(),load=vi.fn((_signal:AbortSignal)=>g.promise),a=new AbortController(),b=new AbortController();
    const first=fetchPrivateCatalog('o','t','p',load,a.signal).catch(e=>e.message),second=fetchPrivateCatalog('o','t','p',load,b.signal);
    a.abort();expect(await first).toContain('cancelled');expect(load.mock.calls[0][0].aborted).toBe(false);
    g.resolve({status:200,body:{products:[]}});await second;expect(privateCacheDiagnostics().consumers).toBe(0);
  });
  it('aborts at last consumer and cannot store a late response after logout',async()=>{
    const g=gate(),load=vi.fn((_signal:AbortSignal)=>g.promise),controller=new AbortController();
    const task=fetchPrivateCatalog('o','t','p',load,controller.signal).catch(e=>e.message);
    controller.abort();expect(await task).toContain('cancelled');expect(load.mock.calls[0][0].aborted).toBe(true);
    clearPrivateCatalog();g.resolve({status:200,body:{products:['old-secret']}});await Promise.resolve();await Promise.resolve();
    expect(readPrivateCatalog(privateCatalogKey('new','new-token','p'))).toBeNull();expect(privateCacheDiagnostics().inFlight).toBe(0);
  });
  it('revalidates by ETag, expiry never permits offline replay, bounded across hundreds of pages',async()=>{
    vi.useFakeTimers();const load=vi.fn(async(_s:AbortSignal,etag?:string)=>({status:etag?304:200,body:{products:[]},etag:'r'}));
    await fetchPrivateCatalog('o','t','p',load);await fetchPrivateCatalog('o','t','p',load);
    expect(load.mock.calls[1][1]).toBe('r');
    for(let i=0;i<300;i++)await fetchPrivateCatalog('o','t','p'+i,load);
    expect(privateCacheDiagnostics()).toEqual({entries:12,inFlight:0,consumers:0});
    vi.advanceTimersByTime(30001);expect(readPrivateCatalog('p299')).toBeNull();
  });
});
