// A cached catalogue is NEVER displayed before live server revalidation.
// Kept separate from every legacy/Play cache. No offline fallback or age state.
function normalizeCatalogEtag(value) {
 // Vercel can weaken validators when compressing the HTTP representation.
 // The decoded JSON uses the same current policy/data fingerprint. Send its
 // canonical token back to the backend, which rechecks the DB before any304.
 return typeof value==='string'&&/^(?:W\/)?"ka-catalog-v1-[a-f0-9]{64}"$/.test(value)?value.replace(/^W\//,''):null;
}
async function loadRevalidatedHome({read,write,request,validate,signal}) {
 let cached=null;
 try {const raw=await read();if(raw&&raw.length<=512*1024){const value=JSON.parse(raw),etag=normalizeCatalogEtag(value.etag);if(etag&&validate(value.data))cached={...value,etag};}}catch{}
 if(signal?.aborted)throw Error('Catalogue request aborted');
 let response=await request(cached?.etag);
 if(response.status===304&&!cached)response=await request();
 if(response.status===304&&cached)return {...response,status:200,data:cached.data};
 if(response.status!==200)throw Error('Catalogue revalidation failed');
 const etag=normalizeCatalogEtag(response.headers?.get?.('etag')??response.headers?.etag);
 if(etag&&validate(response.data)&&!signal?.aborted){
  // Persistence is secondary and cannot delay the first catalogue frame.
  void write(JSON.stringify({etag,data:response.data})).catch(()=>undefined);
 }
 return response;
}
module.exports={loadRevalidatedHome,normalizeCatalogEtag};
