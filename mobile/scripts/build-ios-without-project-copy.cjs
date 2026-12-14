// Same authorized EAS build/profile, with direct archiving of the original repo.
// Only the in-process archive function is replaced; all EAS release checks,
// credentials, upload, native build and hooks remain in the installed CLI.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const {cliPaths,archive}=require('./direct-eas-archive.cjs');
const mobile=path.resolve(__dirname,'..');
function assertDiditInternalTestReadiness(result,now=Date.now()){
 const time=Date.parse(result?.at);
 if(result?.application!=='ce89e5bd-d8a8-4689-a14f-6270c24abfbf'||result?.environment!=='live'||result?.readOnly!==true||result?.documentary18WorkflowConfirmed!==true||result?.enabled!==true||result?.secretMatchedBackend!==true||result?.version!=='v3'||result?.url!=='https://kabijoux.com.br/api/webhooks/age-verification'||result?.adultCatalogueEnabled!==false||result?.privateMediaReady!==false||!Number.isFinite(time)||time>now||now-time>3600000)throw Error('Didit internal TestFlight blocked: the published documentary workflow, authenticated webhook and closed catalogue gates must be confirmed.');
}
function verifyDiditBeforeBuild(){
 const script=path.resolve(mobile,'../backend/scripts/enable-didit-live-webhook.cjs');
 const audit=spawnSync(process.execPath,[script],{cwd:path.dirname(mobile),windowsHide:true,encoding:'utf8',maxBuffer:1024*1024,stdio:['ignore','pipe','pipe']});
 if(audit.status!==0)throw Error('Didit Live configuration could not be audited using the existing official backend access. Build not started.');
 let result;try{result=JSON.parse(audit.stdout.trim());}catch{throw Error('Didit configuration audit response invalid. Build not started.');}
 assertDiditInternalTestReadiness(result);
 console.log('Didit documentary workflow and webhook confirmed for internal TestFlight. Real Live approval remains to be tested by the person in the app; adult catalogue remains closed.');
}
function configureBuildEnvironment(env){
 const {configChecks}=require('./testflight-security-preflight.cjs');
 const eas=JSON.parse(fs.readFileSync(path.join(mobile,'eas.json'))),app=JSON.parse(fs.readFileSync(path.join(mobile,'app.json'))).expo;
 const {effective,results}=configChecks(eas,app,env);if(results.some(r=>!r.ok))throw Error('Build profile configuration failed.');
 // EAS_BUILD_PROFILE is set by the cloud worker, but is not automatically set
 // while the CLI resolves the local dynamic Expo config for job metadata.
 // Give that resolver the same validated public environment as the preflight.
 for(const [key,value] of Object.entries(effective))if(/^(EXPO_PUBLIC_|KA_IOS_HOMOLOGATION_|EAS_BUILD_PROFILE$|EXPO_NO_DOTENV$)/.test(key))process.env[key]=value;
 const {getConfig}=require('@expo/config'),resolved=getConfig(mobile,{skipSDKVersionRequirement:true}).exp;
 if(resolved.version!==effective.KA_IOS_HOMOLOGATION_VERSION||resolved.ios?.buildNumber!==effective.KA_IOS_HOMOLOGATION_BUILD_NUMBER||resolved.ios?.bundleIdentifier!=='com.kabijoux.app'||resolved.updates?.enabled!==false||resolved.extra?.distribution!=='APP_STORE')throw Error('Actual Expo CLI configuration differs from the validated release.');
 return {version:resolved.version,buildNumber:resolved.ios.buildNumber,distribution:resolved.extra.distribution,otaEnabled:resolved.updates.enabled};
}
function main(){
if(path.resolve(process.cwd()).toLowerCase()!==mobile.toLowerCase())throw Error('Run from the original mobile directory.');
verifyDiditBeforeBuild();
const result=spawnSync(process.execPath,[path.join(__dirname,'testflight-security-preflight.cjs'),'--env-file','.env.local'],{cwd:mobile,stdio:'inherit',windowsHide:true});if(result.status!==0){console.error('EAS Build blocked by full preflight.');process.exit(result.status||2);}
const {readEnvFile}=require('./homologation-config.cjs');
console.log('Actual Expo CLI configuration verified: '+JSON.stringify(configureBuildEnvironment(readEnvFile(path.join(mobile,'.env.local')))));
const cli=cliPaths(),repository=require(path.join(cli.build,'build/utils/repository.js'));if(typeof repository.makeProjectTarballAsync!=='function')throw Error('Installed EAS archive interface changed.');repository.makeProjectTarballAsync=async client=>{
 const prepared=await archive(client);
 // EAS deletes the upload path after transfer. Hand it a disposable hard link
 // in the existing artifact directory, retaining the verified archive without
 // duplicating its bytes, a project tree, dependencies or build outputs.
 const uploadPath=path.join(path.dirname(prepared.path),'eas-upload-'+require('node:crypto').randomUUID()+'.tar.gz');
 await fs.promises.link(prepared.path,uploadPath);
 return {path:uploadPath,size:prepared.size};
};
// NoVcs avoids Git case-sensitivity changes; the overridden archive function
// avoids the shallow project copy also used by the default NoVcs packager.
process.env.EAS_NO_VCS='1';process.env.EAS_PROJECT_ROOT=path.resolve(mobile,'..');
process.argv=[process.execPath,cli.entry,'build','--platform','ios','--profile','testflight-adult-security','--non-interactive','--freeze-credentials'];
require(cli.entry);
}
if(require.main===module)main();module.exports={configureBuildEnvironment,assertDiditInternalTestReadiness};
