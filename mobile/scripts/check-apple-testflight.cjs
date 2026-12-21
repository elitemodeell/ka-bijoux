// Read-only App Store Connect audit. Every remote operation is GET.
// Never creates keys, certificates, profiles, builds or submissions.
const fs = require("node:fs");
const { Buffer } = require("node:buffer");
const crypto = require("node:crypto");
const { spawnSync } = require("node:child_process");
const { resolveProfile } = require("./testflight-security-preflight.cjs");
function assessBuilds(builds, included, version, build) {
  const trains = new Map(included.filter(item => item.type === "preReleaseVersions").map(item => [item.id, item.attributes.version]));
  const collision = builds.some(item => item.attributes.version === build && trains.get(item.relationships?.preReleaseVersion?.data?.id) === version);
  const maxBuild = builds.reduce((max, item) => /^\d+$/.test(item.attributes.version) ? Math.max(max, Number(item.attributes.version)) : max, 0);
  return { collision, maxBuild, ok: !collision && Number(build) > maxBuild };
}
function assessAgeRating(metadata) {
  if (!metadata?.ageRatingRead || !metadata.ageRatingDeclarations?.length) return false;
  const drafts = metadata.ageRatingDeclarations.filter(row => row.appStoreState && row.appStoreState !== 'READY_FOR_SALE');
  const relevant = drafts.length ? drafts : metadata.ageRatingDeclarations;
  return relevant.every(row => row.ageRatingOverrideV2 === 'EIGHTEEN_PLUS' || ['EIGHTEEN_PLUS','NINETEEN_PLUS','TWENTY_PLUS','TWENTY_ONE_PLUS'].includes(row.appStoreAgeRatingV2 || row.appStoreAgeRating));
}
async function auditApple(env=process.env, request=fetch, credential) {
  if(!credential){
    const local=["KA_BIJOUX_ASC_KEY_ID","KA_BIJOUX_ASC_ISSUER_ID","KA_BIJOUX_ASC_P8_PATH"].every(key=>env[key])&&fs.existsSync(env.KA_BIJOUX_ASC_P8_PATH);
    credential=local?{issuer:env.KA_BIJOUX_ASC_ISSUER_ID,keyId:env.KA_BIJOUX_ASC_KEY_ID,privateKey:fs.readFileSync(env.KA_BIJOUX_ASC_P8_PATH),source:"LOCAL_PRIVATE_FILE"}:await require("./eas-apple-credential.cjs").loadEasAppleCredential();
  }
  const enc = value => Buffer.from(JSON.stringify(value)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const content = `${enc({ alg: "ES256", kid: credential.keyId, typ: "JWT" })}.${enc({ iss: credential.issuer, iat: now, exp: now + 900, aud: "appstoreconnect-v1" })}`;
  let jwt;
  try{jwt = `${content}.${crypto.sign("sha256", Buffer.from(content), { key: credential.privateKey, dsaEncoding: "ieee-p1363" }).toString("base64url")}`;}
  finally{if(Buffer.isBuffer(credential.privateKey))credential.privateKey.fill(0);credential.privateKey=undefined;}
  const origin = "https://api.appstoreconnect.apple.com";
  async function get(path) {
    const url = new URL(path, `${origin}/v1/`);
    if (url.origin !== origin || !url.pathname.startsWith("/v1/")) throw new Error("Unexpected Apple pagination origin.");
    const response = await request(url, { method: "GET", headers: { Authorization: `Bearer ${jwt}` }, redirect: "error", signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`Apple read-only request failed: HTTP ${response.status}. Confirm API role, app access, membership and agreements.`);
    return response.json();
  }
  const eas = JSON.parse(fs.readFileSync(require.resolve("../eas.json"), "utf8"));
  const profile = resolveProfile(eas);
  const appId = eas.submit["testflight-adult-security"].ios.ascAppId;
  const app = await get(`apps/${appId}?fields[apps]=bundleId,name`);
  if (app.data.attributes.bundleId !== "com.kabijoux.app") throw new Error("App Store Connect bundle mismatch.");
  const builds = [], included = [];
  let next = `builds?filter[app]=${appId}&sort=-uploadedDate&limit=200&include=preReleaseVersion`;
  let pages = 0;
  while (next) {
    if (++pages > 25) throw new Error("Build history exceeds audit limit; uniqueness remains unconfirmed.");
    const result = await get(next);
    builds.push(...result.data); included.push(...(result.included ?? []));
    next = result.links?.next;
  }
  const version = profile.env.KA_IOS_HOMOLOGATION_VERSION, build = profile.env.KA_IOS_HOMOLOGATION_BUILD_NUMBER;
  const assessment = assessBuilds(builds, included, version, build);
  const ids=await get("bundleIds?filter[identifier]=com.kabijoux.app");
  const bundleId=ids.data?.[0]?.id;
  async function list(path){const result=[];let next=path,pages=0;while(next){if(++pages>25)throw new Error("Apple signing pagination limit reached.");const r=await get(next);result.push(...r.data);next=r.links?.next;}return result;}
  const certificates=await list("certificates?limit=200");
  const profiles=await list("profiles?limit=200&include=bundleId,certificates");
  const expected=credential.source==="EAS_STORED_KEY"?credential.signingIdentity:undefined;
  const signingAvailable=(credential.source!=="EAS_STORED_KEY"||Boolean(expected?.certificateId&&expected?.profileId))&&assessSigning(certificates,profiles,bundleId,Date.now(),expected);
  const metadata={capabilitiesRead:false,capabilityTypes:[],ageRatingRead:false,ageRatingDeclarations:[]};
  try {
    const capabilities=await list(`bundleIds/${bundleId}/bundleIdCapabilities`);
    metadata.capabilityTypes=capabilities.map(item=>item.attributes.capabilityType).sort();metadata.capabilitiesRead=true;
  } catch { /* Missing capability read permission never becomes a capability approval. */ }
  try {
    const infos=await list(`apps/${appId}/appInfos?limit=200`);
    for(const info of infos){
      const rating=await get(`appInfos/${info.id}/ageRatingDeclaration`);
      metadata.ageRatingDeclarations.push({appStoreState:info.attributes?.appStoreState,appStoreAgeRating:info.attributes?.appStoreAgeRating,appStoreAgeRatingV2:info.attributes?.appStoreAgeRatingV2,brazilAgeRating:info.attributes?.brazilAgeRating,brazilAgeRatingV2:info.attributes?.brazilAgeRatingV2,...rating.data.attributes});
    }
    metadata.ageRatingRead=infos.length>0;
  } catch { /* Preserve signing evidence; report age-rating inspection as incomplete. */ }
  return { appId, bundle: app.data.attributes.bundleId, candidateVersion: version, candidateBuild: build, inspectedBuilds: builds.length, ...assessment,signingAvailable,credentialSource:credential.source,metadata,ageRating18Configured:assessAgeRating(metadata) };
}
function assessSigning(certificates,profiles,bundleId,now=Date.now(),expected){
  const validCertificates=new Set(certificates.filter(c=>(!expected||c.id===expected.certificateId)&&["IOS_DISTRIBUTION","DISTRIBUTION"].includes(c.attributes.certificateType)&&Date.parse(c.attributes.expirationDate)>now).map(c=>c.id));
  return Boolean(bundleId)&&profiles.some(profile=>{
    const a=profile.attributes,encoded=Buffer.from(a.profileContent??"","base64");
    let payload=encoded.toString("utf8");
    if(!payload.includes("<key>Entitlements</key>")){
      const openssl=["C:/Program Files/Git/usr/bin/openssl.exe","C:/Program Files/Git/mingw64/bin/openssl.exe"].find(fs.existsSync)||"openssl";
      const decoded=spawnSync(openssl,["cms","-verify","-inform","DER","-noverify"],{input:encoded,encoding:"utf8",windowsHide:true,maxBuffer:2*1024*1024});
      payload=decoded.status===0?decoded.stdout:"";
    }
    return (!expected||profile.id===expected.profileId)&&a.profileType==="IOS_APP_STORE"&&a.profileState==="ACTIVE"&&Date.parse(a.expirationDate)>now&&
      profile.relationships?.bundleId?.data?.id===bundleId&&profile.relationships?.certificates?.data?.some(c=>validCertificates.has(c.id))&&
      /<key>aps-environment<\/key>\s*<string>production<\/string>/.test(payload)&&payload.includes("com.apple.developer.applesignin")&&payload.includes("com.kabijoux.app");
  });
}
async function main(){
  const result=await auditApple();
  console.log(JSON.stringify(result,null,2));
  console.log("Read-only Apple history and signing audit; EAS identities are matched when its key is used. Device tests, age rating and privacy review remain. Nothing uploaded or published.");
  if (!result.ok||!result.signingAvailable) process.exitCode = 2;
}
if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 2; });
module.exports = { assessBuilds, auditApple, assessSigning, assessAgeRating };
