const {publicSupabaseKey}=require("./staging-config.cjs");
const CURRENT_API="https://kabijoux.com.br",CURRENT_SUPABASE="https://sxohqngzypmxtmuulfoa.supabase.co";
// Known legacy restricted asset: HEAD checks denial without downloading/displaying pixels.
// This regression sample does not replace the full origin/alias/CDN inventory.
const RESTRICTED_IMAGE_PROBE="/uploads/products/amoxsex-gel.png";
function currentEnvironmentChecks(env){
  return [
    {key:"CURRENT_API_ORIGIN",ok:env.EXPO_PUBLIC_API_URL===CURRENT_API},
    {key:"CURRENT_SITE_ORIGIN",ok:env.EXPO_PUBLIC_SITE_URL===CURRENT_API},
    {key:"CURRENT_SUPABASE_PROJECT",ok:env.EXPO_PUBLIC_SUPABASE_URL===CURRENT_SUPABASE},
    {key:"CURRENT_PUBLIC_SUPABASE_KEY",ok:publicSupabaseKey(env)},
  ];
}
function assertCurrentEnvironment(env){const failed=currentEnvironmentChecks(env).filter(item=>!item.ok);if(failed.length)throw new Error(`Current-project TestFlight configuration blocked: ${failed.map(item=>item.key).join(", ")}`);}
function assertCurrentDatabaseUrl(value){
  try{
    const url=new URL(value),user=decodeURIComponent(url.username),project="sxohqngzypmxtmuulfoa";
    const direct=url.hostname===`db.${project}.supabase.co`&&user==="postgres";
    const pooler=url.hostname.endsWith(".pooler.supabase.com")&&user===`postgres.${project}`;
    if(!["postgres:","postgresql:"].includes(url.protocol)||(!direct&&!pooler)||decodeURIComponent(url.pathname)!=="/postgres"||!["","5432","6543"].includes(url.port))throw new Error();
  }catch{throw new Error("Explicit current Supabase database host/user required. A project reference in a password or query does not identify the database.");}
}
module.exports={CURRENT_API,CURRENT_SUPABASE,RESTRICTED_IMAGE_PROBE,currentEnvironmentChecks,assertCurrentEnvironment,assertCurrentDatabaseUrl};
