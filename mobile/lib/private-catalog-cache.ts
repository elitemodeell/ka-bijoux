// Memory only: no AsyncStorage, files, age proof or cross-session replay.
type Entry = { body: any; etag?: string; expiresAt: number };
const entries = new Map<string, Entry>();
type Pending = { controller: AbortController; promise: Promise<Entry>; consumers: number };
const pending = new Map<string, Pending>();
let identity = '', epoch = 0;
let purgeImages: (() => void) | undefined;
export function registerPrivateImagePurge(purge: () => void) { purgeImages = purge; }
export function clearPrivateCatalog() { for(const item of pending.values()) item.controller.abort(); pending.clear(); entries.clear(); identity = ''; epoch++; purgeImages?.(); }
export const privateMediaEpoch = () => epoch;
export function privateCatalogKey(owner: string, token: string, query: string) {
  const current = `${owner}:${token}`;
  if (identity !== current) { clearPrivateCatalog(); identity = current; }
  return query;
}
export function readPrivateCatalog(key: string) {
  const item = entries.get(key);
  return item && item.expiresAt > Date.now() ? item : null;
}
export function storePrivateCatalog(key: string, body: unknown, etag?: string) {
  if(entries.has(key)) entries.delete(key);
  if (entries.size >= 12) entries.delete(entries.keys().next().value!);
  entries.set(key, { body, etag, expiresAt: Date.now() + 30_000 });
}

// Shared request ownership, bounded cache and last-consumer cancellation. A
// response arriving after logout/token rotation cannot repopulate private data.
export function fetchPrivateCatalog(owner:string, token:string, query:string,
  fetcher:(signal:AbortSignal, etag?:string)=>Promise<{status:number;body?:any;etag?:string}>,
  signal?:AbortSignal, preferPrefetch=false):Promise<Entry> {
  const key=privateCatalogKey(owner,token,query), generation=epoch, cached=readPrivateCatalog(key);
  if(signal?.aborted) return Promise.reject(new Error('Private request cancelled'));
  if(preferPrefetch && cached) return Promise.resolve(cached);
  let work=pending.get(key);
  if(!work){
    const controller=new AbortController();
    const next:Pending={controller,consumers:0,promise:Promise.resolve(null as unknown as Entry)};
    next.promise=(async()=>{
      const response=await fetcher(controller.signal,cached?.etag);
      if(controller.signal.aborted || epoch!==generation || identity!==`${owner}:${token}`) throw Error('Private session changed');
      const body=response.status===304?cached?.body:response.body;
      if(!body || !Array.isArray(body.products)) throw Error('Invalid private catalogue');
      storePrivateCatalog(key,body,response.etag??cached?.etag);
      return entries.get(key)!;
    })().finally(()=>{if(pending.get(key)===next)pending.delete(key);});
    work=next; pending.set(key,work);
  }
  const item=work; item.consumers++;
  return new Promise((resolve,reject)=>{
    let settled=false;
    const finish=(error:unknown,value?:Entry)=>{if(settled)return;settled=true;signal?.removeEventListener('abort',cancel);if(--item.consumers===0 && pending.get(key)===item){pending.delete(key);item.controller.abort();}if(error)reject(error);else resolve(value!);};
    const cancel=()=>finish(new Error('Private request cancelled'));
    signal?.addEventListener('abort',cancel,{once:true});
    item.promise.then(value=>finish(null,value),error=>finish(error));
  });
}
export function privateCacheDiagnostics(){return {entries:entries.size,inFlight:pending.size,consumers:[...pending.values()].reduce((n,p)=>n+p.consumers,0)};}
