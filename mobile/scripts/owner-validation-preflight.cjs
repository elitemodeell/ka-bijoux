// Explicitly isolated OTA contract for the original production-backed iOS app.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const mobile=path.resolve(__dirname,'..');
const eas=JSON.parse(fs.readFileSync(path.join(mobile,'eas.json'))),app=JSON.parse(fs.readFileSync(path.join(mobile,'app.json'))).expo;
const profile=require('./testflight-security-preflight.cjs').resolveProfile(eas,'testflight-owner-validation');
const localFile=path.join(mobile,'.env.local');
const local=fs.existsSync(localFile)?require('./homologation-config.cjs').readEnvFile(localFile):{};
const env={...Object.fromEntries(Object.entries(local).filter(([key])=>key.startsWith('EXPO_PUBLIC_'))),...process.env,...profile.env,EAS_BUILD_PROFILE:'testflight-owner-validation'};
require('../../shared/current-testflight-config.cjs').assertCurrentEnvironment(env);
const previous={...process.env};Object.assign(process.env,env);
try{
 const c=require('../app.config.js')({config:app});
 assert.equal(c.ios.bundleIdentifier,'com.kabijoux.app');assert.equal(c.extra.eas.projectId,'0d5ab81a-3a19-47f3-96e6-90d8e2767e93');
 assert.equal(c.version,'1.1.7');assert.equal(c.ios.buildNumber,'65');assert.equal(c.extra.distribution,'APP_STORE');
 assert.equal(c.updates.enabled,true);assert.equal(c.runtimeVersion,'1.2.1-owner-validation');assert.equal(c.updates.requestHeaders['expo-channel-name'],'testflight-owner-validation');assert.equal(profile.channel,'testflight-owner-validation');
 assert.notEqual(c.runtimeVersion,'1.2.0');assert.notEqual(c.updates.requestHeaders['expo-channel-name'],'production');
 assert.equal(env.EXPO_PUBLIC_API_URL,'https://kabijoux.com.br');assert.equal(env.EXPO_PUBLIC_AUTH_GOOGLE_ENABLED,'true');
 console.log(JSON.stringify({passed:true,originalApp:true,version:c.version,build:c.ios.buildNumber,otaEnabled:true,runtime:c.runtimeVersion,channel:profile.channel,realProductionBackend:true,publicOtaChannelChanged:false,appReviewAuthorized:false}));
}finally{for(const k of Object.keys(process.env))if(!Object.hasOwn(previous,k))delete process.env[k];Object.assign(process.env,previous);}
