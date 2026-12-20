// Uses only the key already assigned to this app in EAS, through read-only queries.
// No download file, logging, credential creation, update, revocation or upload.
const fs=require("node:fs"),path=require("node:path");
const {Buffer}=require("node:buffer");
async function loadEasAppleCredential(client){
  try{
    if(!client){
      const candidates=[process.env.EAS_CLI_JS_PATH,process.env.APPDATA&&path.join(process.env.APPDATA,"npm/node_modules/eas-cli/bin/run"),"/opt/homebrew/lib/node_modules/eas-cli/bin/run","/usr/local/lib/node_modules/eas-cli/bin/run"].filter(Boolean);
      const cli=candidates.find(file=>fs.existsSync(file));if(!cli)throw new Error();
      const root=path.resolve(path.dirname(cli),"../build");
      const {getStateJsonPath}=require(path.join(root,"utils/paths"));
      const auth=fs.existsSync(getStateJsonPath())?JSON.parse(fs.readFileSync(getStateJsonPath(),"utf8")).auth:{};
      if(!process.env.EXPO_TOKEN&&!auth?.sessionSecret)throw new Error();
      const {createGraphqlClient}=require(path.join(root,"commandUtils/context/contextUtils/createGraphqlClient"));
      client=createGraphqlClient({accessToken:process.env.EXPO_TOKEN,sessionSecret:auth?.sessionSecret});
    }
    const app=await client.query(`query { app { byFullName(fullName: "@ka-bijoux/ka-bijoux") { iosAppCredentials { appleAppIdentifier { bundleIdentifier } appStoreConnectApiKeyForSubmissions { id } iosAppBuildCredentialsList { iosDistributionType distributionCertificate { developerPortalIdentifier } provisioningProfile { developerPortalIdentifier } } } } } }`,{},{requestPolicy:"network-only",noRetry:true}).toPromise();
    if(app.error)throw new Error();
    const appCredential=app.data.app.byFullName.iosAppCredentials.find(item=>item.appleAppIdentifier.bundleIdentifier==="com.kabijoux.app");
    const id=appCredential?.appStoreConnectApiKeyForSubmissions?.id;
    if(!id)throw new Error();
    const response=await client.query(`query($id:ID!) { appStoreConnectApiKey { byId(id:$id) { issuerIdentifier keyIdentifier keyP8 } } }`,{id},{requestPolicy:"network-only",noRetry:true}).toPromise();
    if(response.error)throw new Error();
    const key=response.data.appStoreConnectApiKey.byId;
    if(!key.issuerIdentifier||!key.keyIdentifier||!key.keyP8)throw new Error();
    const signing=appCredential.iosAppBuildCredentialsList?.find(item=>item.iosDistributionType==="APP_STORE");
    const credential={issuer:key.issuerIdentifier,keyId:key.keyIdentifier,privateKey:Buffer.from(key.keyP8,"utf8"),source:"EAS_STORED_KEY",signingIdentity:{certificateId:signing?.distributionCertificate?.developerPortalIdentifier,profileId:signing?.provisioningProfile?.developerPortalIdentifier}};
    key.keyP8=undefined;
    return credential;
  }catch{throw new Error("Authorized EAS signing-key read unavailable. Restore the original local .p8 or confirm existing EAS app/credential read permissions; no key was saved or printed.");}
}
module.exports={loadEasAppleCredential};
