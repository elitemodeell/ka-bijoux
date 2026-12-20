const fs=require("node:fs"),path=require("node:path");
const {spawnSync}=require("node:child_process");
const {environmentChecks}=require("./homologation-config.cjs");
const keys=["EXPO_PUBLIC_API_URL","EXPO_PUBLIC_SITE_URL","EXPO_PUBLIC_SUPABASE_URL","EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY","EXPO_PUBLIC_SUPABASE_ANON_KEY"];
function selectedValues(text){
  const env={};let current;
  for(const line of text.split(/\r?\n/)){
    const name=line.match(/^Name\s+(\S+)\s*$/);
    if(name){current=keys.includes(name[1])?name[1]:undefined;continue;}
    const value=line.match(/^Value\s+(.*)$/);if(current&&value)env[current]=value[1].trim();
  }
  return env;
}
function comparePreview(expected,actual){
  const required=keys.slice(0,3);
  const publicKey=env=>env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY||env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  return environmentChecks(actual).every(item=>item.ok)&&required.every(key=>expected[key]===actual[key])&&Boolean(publicKey(expected))&&publicKey(expected)===publicKey(actual);
}
function checkEasPreview(expected,environment="preview"){
  const candidates=[process.env.EAS_CLI_JS_PATH,process.env.APPDATA&&path.join(process.env.APPDATA,"npm/node_modules/eas-cli/bin/run"),"/opt/homebrew/lib/node_modules/eas-cli/bin/run","/usr/local/lib/node_modules/eas-cli/bin/run"].filter(Boolean);
  const cli=candidates.find(file=>fs.existsSync(file));
  if(!cli)return {key:"EAS_ENVIRONMENT_MATCH",ok:false,reason:"Configure the installed EAS CLI or EAS_CLI_JS_PATH; no remote change performed."};
  if(!["preview","production"].includes(environment))return {key:"EAS_ENVIRONMENT_MATCH",ok:false};
  const currentProfile=environment==="production"&&expected.EXPO_PUBLIC_KA_ENVIRONMENT==="current-testflight";
  const args=currentProfile?[path.join(__dirname,'read-official-eas-public-environment.cjs')]:[cli,"env:list",environment,"--format","long"];
  const result=spawnSync(process.execPath,args,{cwd:path.resolve(__dirname,".."),env:{...process.env,CI:"1",EXPO_NO_TELEMETRY:"1"},encoding:"utf8",timeout:50000});
  if(result.status!==0)return {key:"EAS_ENVIRONMENT_MATCH",ok:false,reason:"Cannot read the selected EAS environment within 50 seconds; remote output suppressed."};
  const actual=selectedValues(result.stdout);
  const current=environment==="production"&&expected.EXPO_PUBLIC_KA_ENVIRONMENT==="current-testflight";
  const actualKey=actual.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY||actual.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  const expectedKey=expected.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY||expected.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  const matches=current?require("../../shared/current-testflight-config.cjs").currentEnvironmentChecks(actual).every(item=>item.ok)&&[...keys.slice(0,3)].every(key=>actual[key]===expected[key])&&actualKey===expectedKey:comparePreview(expected,actual);
  return {key:"EAS_ENVIRONMENT_MATCH",ok:matches,reason:"Read-only comparison with the selected EAS environment; no public key values printed."};
}
module.exports={selectedValues,comparePreview,checkEasPreview};
