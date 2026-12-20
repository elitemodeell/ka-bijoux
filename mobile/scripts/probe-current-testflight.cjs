const {CURRENT_API,RESTRICTED_IMAGE_PROBE,currentEnvironmentChecks}=require("../../shared/current-testflight-config.cjs");
const {CURRENT_SECURITY_REVISION}=require("../../shared/current-release-contract.cjs");
async function probeCurrent(env,request=fetch){
  if(currentEnvironmentChecks(env).some(item=>!item.ok))return {key:"CURRENT_BACKEND_READY",ok:false,reason:"Explicit current-project configuration required."};
  try{
    const response=await request(`${CURRENT_API}/api/app-store/readiness`,{method:"GET",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(20000)});
    if(!response.ok)return {key:"CURRENT_BACKEND_READY",ok:false,reason:`Backend readiness HTTP ${response.status}; deployment/migration/catalogue review must be completed first.`};
    const body=await response.json(),required=["currentProject","adultClosed","schema","directDatabaseClosed","catalogue","authentication","checkoutConfiguration","sharedMediaGuard"];
    const contract=body.contract==="ka-current-testflight-v1"&&body.securityRevision===CURRENT_SECURITY_REVISION&&body.distribution==="APP_STORE"&&body.adultEnabled===false&&body.ready===true&&required.every(key=>body.checks?.[key]===true);
    if(!contract)return {key:"CURRENT_BACKEND_READY",ok:false,reason:"Required schema/catalogue/security checks or the compiled media/subcategory security revision are incomplete. Deploy the tested backend before building."};
    const get=path=>request(`${CURRENT_API}${path}`,{method:"GET",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(10000)});
    const [catalogue,cart,adult,methods,image]=await Promise.all([get("/api/app-store/products?pageSize=1"),get("/api/app-store/cart"),get("/api/products?line=adult&pageSize=1"),get("/api/app-store/payments/methods"),request(`${CURRENT_API}${RESTRICTED_IMAGE_PROBE}`,{method:"HEAD",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(10000)})]);
    const payload=catalogue.ok?await catalogue.json():null;
    const product=payload?.data?.products?.[0];
    const general=catalogue.ok&&product&&Number(product.stock)>0&&product.images?.length>0&&product.category?.slug!=="sex-shop";
    await cart.body?.cancel();await adult.body?.cancel();await methods.body?.cancel();
    const primary=Boolean(general&&cart.status===401&&[401,403].includes(adult.status)&&[401,403,404].includes(image.status)&&methods.ok);
    if(!primary)return {key:"CURRENT_BACKEND_READY",ok:false,reason:"Catalogue, authentication, adult denial, legacy image or payment methods failed."};
    const presentation=await get('/api/app-store/presentation');
    const initial=presentation.ok?await presentation.json():null;
    if(!initial?.data?.presentationOnly||initial.data.sections?.length!==0)return {key:'CURRENT_BACKEND_READY',ok:false,reason:'Deploy the tested performance backend before build51: reviewed progressive presentation is unavailable.'};
    const imageRoute=`/api/app-store/products/${encodeURIComponent(product.id)}/image?w=256&photo=${encodeURIComponent(product.images[0].url)}`;
    const preview=await get(imageRoute),previewOk=preview.status===200&&/^image\/webp/.test(preview.headers.get('content-type')??'')&&/private.*no-store/.test(preview.headers.get('cache-control')??'');
    await preview.body?.cancel();
    const deniedPhoto=await get(`/api/app-store/products/${encodeURIComponent(product.id)}/image?w=256&photo=${encodeURIComponent(RESTRICTED_IMAGE_PROBE)}`);const deniedOk=deniedPhoto.status===404;await deniedPhoto.body?.cancel();
    if(!previewOk||!deniedOk)return {key:'CURRENT_BACKEND_READY',ok:false,reason:'The reviewed product thumbnail endpoint is unavailable or an unowned restricted source was not denied. Do not build an app with missing/unsafe images.'};
    const media=await require("./probe-current-media.cjs").probeMedia(request);
    return {key:"CURRENT_BACKEND_READY",ok:media.ok,media,reason:`Read-only API/media checks: ${media.checked}/${media.expected??0} inventoried origins checked. ${media.reason}`};
  }catch{return {key:"CURRENT_BACKEND_READY",ok:false,reason:"Current backend unavailable. No alternate API or legacy catalogue fallback."};}
}
module.exports={probeCurrent};
