const {stagingOrigin}=require("./homologation-config.cjs");
async function probeStaging(env,request=fetch){
  if(!stagingOrigin(env.EXPO_PUBLIC_API_URL)||!env.STAGING_READINESS_TOKEN||env.STAGING_READINESS_TOKEN.length<32)return {ok:false,key:"STAGING_BACKEND_FUNCTIONAL",reason:"Missing isolated API or STAGING_READINESS_TOKEN."};
  try{
    const response=await request(`${new URL(env.EXPO_PUBLIC_API_URL).origin}/api/internal/staging-readiness`,{method:"GET",headers:{Authorization:`Bearer ${env.STAGING_READINESS_TOKEN}`},redirect:"error",cache:"no-store",signal:AbortSignal.timeout(45000)});
    if(!response.ok)return {ok:false,key:"STAGING_BACKEND_FUNCTIONAL",reason:`Staging readiness HTTP ${response.status}; no production fallback.`};
    const body=await response.json();
    const required=["configuration","schema","databasePolicies","catalogue","ageSchema","auth","storage","paymentSandbox"];
    const ok=body.ready===true&&body.environment==="homologation"&&body.distribution==="APP_STORE"&&body.adultEnabled===false&&required.every(key=>body.checks?.[key]===true);
    return {ok,key:"STAGING_BACKEND_FUNCTIONAL",reason:ok?"Authenticated readiness response passed; no data changed.":"Incomplete or unsafe staging readiness response.",ageProviderSandboxVerified:body.ageProvider?.configured===true&&body.ageProvider?.providerSandboxCallbackObserved===true};
  }catch{return {ok:false,key:"STAGING_BACKEND_FUNCTIONAL",reason:"Staging unavailable; no production fallback."};}
}
module.exports={probeStaging};
