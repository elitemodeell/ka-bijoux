// Read-only release gate. HEAD plus bounded JSON confirmation for Storage 400s.
// Never prints URLs, saves pixels or changes provider-side state.
const inventory=require("../../shared/current-restricted-media-probes.json");
const {CURRENT_API,CURRENT_SUPABASE}=require("../../shared/current-testflight-config.cjs");
const isImage=response=>(response.headers.get("content-type")||"").toLowerCase().startsWith("image/");
async function confirmedDenial(url,kind,request,signal){
  const options={redirect:"error",cache:"no-store",signal};
  const response=await request(url,{...options,method:"HEAD"});
  const denied=[401,403,404].includes(response.status)&&!isImage(response);
  const optimizer=kind==="OPTIMIZER"&&response.status===400&&response.headers.get("x-vercel-error")==="INVALID_IMAGE_OPTIMIZE_REQUEST"&&/^text\/plain(?:;|$)/i.test(response.headers.get("content-type")||"");
  await response.body?.cancel();
  if(denied||optimizer)return true;
  // A bare HEAD 400 is ambiguous. Accept only the missing-object JSON from
  // this fixed Supabase origin, confirmed with GET of the exact same URL.
  const parsed=new URL(url);
  if(response.status!==400||parsed.origin!==CURRENT_SUPABASE||!parsed.pathname.startsWith("/storage/v1/object/public/"))return false;
  const confirmation=await request(url,{...options,method:"GET"});
  if(confirmation.status!==400||!/^application\/json(?:;|$)/i.test(confirmation.headers.get("content-type")||"")){await confirmation.body?.cancel();return false;}
  if(!confirmation.body)return false;
  const reader=confirmation.body.getReader();let size=0;const chunks=[];
  try{
    while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>4096)return false;chunks.push(Buffer.from(value));}
    const body=JSON.parse(Buffer.concat(chunks).toString("utf8"));
    return String(body.statusCode)==="404"&&body.code==="NoSuchKey"&&body.message==="Object not found";
  }catch{return false;}finally{await reader.cancel().catch(()=>{});}
}
async function probeMedia(request=fetch,manifest=inventory){
  if(manifest.version!==1||manifest.unsupportedOrigins?.length||!manifest.sources?.length)return {ok:false,checked:0,reason:"Restricted-media inventory unavailable or contains unreviewed origins."};
  const allowed=entry=>entry.origin==="WEB"?/^\/(uploads|imagens|images)\//.test(entry.path):entry.origin==="SUPABASE"&&entry.path.startsWith("/storage/v1/object/public/");
  if(manifest.sources.some(entry=>!allowed(entry)||entry.path.includes("?")||entry.path.includes("#")||entry.path.startsWith("//")))return {ok:false,checked:0,reason:"Unexpected media probe path; no request performed."};
  const jobs=manifest.sources.map(entry=>({url:new URL(entry.path,entry.origin==="WEB"?CURRENT_API:CURRENT_SUPABASE).href,kind:"ORIGINAL"}));
  // Closing originals does not prove a previously cached optimizer URL is closed.
  // Probe one known source from each origin at the same key used by the release
  // smoke. This is a release gate, not a complete CDN/cache audit.
  for(const origin of ["WEB","SUPABASE"]){
    const sample=manifest.sources.find(entry=>entry.origin===origin);if(!sample)continue;
    const source=new URL(sample.path,origin==="WEB"?CURRENT_API:CURRENT_SUPABASE);
    const optimizer=new URL("/_next/image",CURRENT_API);optimizer.searchParams.set("url",source.href);optimizer.searchParams.set("w","640");optimizer.searchParams.set("q","75");
    jobs.push({url:optimizer.href,kind:"OPTIMIZER"});
  }
  let cursor=0,checked=0,denied=0,failed=false;
  // Inventory expanded from298 to578 paths; removed Storage objects require a
  // second, bounded GET. Scale the overall deadline without changing denial
  // semantics. Each endpoint attempt is bounded to20 seconds. An unavailable origin
  // still fails closed immediately.
  const deadlineMs=Math.min(600000,Math.max(45000,jobs.length*800));
  const controller=new AbortController(),timer=setTimeout(()=>{failed=true;controller.abort();},deadlineMs);
  let failure;
  async function worker(){
    while(!failed&&cursor<jobs.length){
      const index=cursor++,entry=jobs[index];let observation;
      // Retry only a transport failure. A public image, redirect,429,500 or
      // ambiguous HTTP response immediately blocks; it is never retried away.
      for(let attempt=0;attempt<2&&!failed;attempt++)try{
        const observe=async(...args)=>{const r=await request(...args);observation={status:r.status,type:(r.headers.get('content-type')||'').split(';')[0]};return r;};
        const closed=await confirmedDenial(entry.url,entry.kind,observe,AbortSignal.any([controller.signal,AbortSignal.timeout(20000)]));checked++;
        if(closed)denied++;else{failure={jobIndex:index,kind:entry.kind,category:'UNCONFIRMED_HTTP_DENIAL',...observation};failed=true;controller.abort();}break;
      }catch(error){if(controller.signal.aborted)break;if(attempt===0){await new Promise(resolve=>setTimeout(resolve,150));continue;}failure={jobIndex:index,kind:entry.kind,category:'TRANSPORT_UNAVAILABLE',errorName:/^[A-Za-z]+$/.test(error.name||'')?error.name:'Error',code:/^[A-Z_0-9]+$/.test(error.cause?.code||'')?error.cause.code:undefined};failed=true;controller.abort();}
    }
  }
  try{await Promise.all(Array.from({length:Math.min(4,manifest.sources.length)},worker));}finally{clearTimeout(timer);}
  return {ok:!failed&&denied===jobs.length,checked,expected:jobs.length,sourceExpected:manifest.sources.length,optimizerSamplesExpected:jobs.length-manifest.sources.length,failure,reason:"All inventoried originals and representative optimizer URLs require confirmed denial. Typed optimizer400 and GET-confirmed missing Storage objects are accepted; public images, ambiguous responses and unavailable origins block. "+(failure?JSON.stringify(failure):failed?'Overall bounded audit deadline reached.':'Every required endpoint confirmed closed.')};
}
module.exports={probeMedia,confirmedDenial};
