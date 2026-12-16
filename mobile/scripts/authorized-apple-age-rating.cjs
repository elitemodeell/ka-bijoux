// Explicit merchant-authorized age-rating metadata only. No App Review submission.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {loadEasAppleCredential}=require('./eas-apple-credential.cjs');
const OUT=path.resolve(__dirname,'../../artifacts/adult-media');
function validateAgeReadback(before,after){
 if(after.ageRatingOverrideV2!=='EIGHTEEN_PLUS'||after.userGeneratedContent!==true||after.ageAssurance!==true||after.matureOrSuggestiveThemes!=='FREQUENT_OR_INTENSE')throw Error('Apple age questionnaire readback inconsistent.');
 const submitted=new Set(['ageRatingOverrideV2','userGeneratedContent','ageRatingOverride','ageAssurance','matureOrSuggestiveThemes']);
 if(Object.keys(before).some(key=>!submitted.has(key)&&JSON.stringify(before[key])!==JSON.stringify(after[key])))throw Error('Unexpected Apple content-answer change.');
 return true;
}
async function client(){const k=await loadEasAppleCredential(),enc=o=>Buffer.from(JSON.stringify(o)).toString('base64url'),now=Math.floor(Date.now()/1000),content=enc({alg:'ES256',kid:k.keyId,typ:'JWT'})+'.'+enc({iss:k.issuer,iat:now,exp:now+900,aud:'appstoreconnect-v1'});let jwt;try{jwt=content+'.'+crypto.sign('sha256',Buffer.from(content),{key:k.privateKey,dsaEncoding:'ieee-p1363'}).toString('base64url');}finally{k.privateKey.fill(0);k.privateKey=undefined;}
 return async(method,route,body)=>{const url=new URL(route,'https://api.appstoreconnect.apple.com/v1/');if(url.origin!=='https://api.appstoreconnect.apple.com'||!url.pathname.startsWith('/v1/'))throw Error('Unexpected Apple origin.');if(method!=='GET'&&!(method==='PATCH'&&/^\/v1\/ageRatingDeclarations\/[A-Za-z0-9-]+$/.test(url.pathname))&&!(method==='POST'&&url.pathname==='/v1/appStoreVersions'))throw Error('Unauthorized Apple operation.');const r=await fetch(url,{method,headers:{Authorization:'Bearer '+jwt,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,redirect:'error',signal:AbortSignal.timeout(20000)});const data=await r.json();if(!r.ok){const errors=data.errors?.map(e=>({status:e.status,code:e.code,title:e.title,detail:e.detail}));fs.writeFileSync(path.join(OUT,'authorized-apple-last-error.json'),JSON.stringify({at:new Date().toISOString(),method,status:r.status,errors},null,2));throw Error('Apple metadata operation HTTP '+r.status+'; inspect private sanitized error.');}return data;};
}
async function run(apply=false){const request=await client(),app='6798015933';const a=await request('GET',`apps/${app}`);if(a.data.attributes.bundleId!=='com.kabijoux.app')throw Error('Wrong Apple app.');
 const versions=await request('GET',`apps/${app}/appStoreVersions?filter[platform]=IOS&limit=200`),infos=await request('GET',`apps/${app}/appInfos?limit=200`),details=[];
 for(const info of infos.data){const rating=await request('GET',`appInfos/${info.id}/ageRatingDeclaration`);details.push({infoId:info.id,state:info.attributes.appStoreState,rating:rating.data});}
 const report={at:new Date().toISOString(),versions:versions.data.map(v=>({id:v.id,...v.attributes})),infos:details,remoteChanges:false};fs.writeFileSync(path.join(OUT,'authorized-apple-age-plan.json'),JSON.stringify(report,null,2)+'\n');
 if(!apply){console.log(JSON.stringify({versions:report.versions.map(v=>({id:v.id,version:v.versionString,state:v.appStoreState})),infos:details}));return;}
 let draft=details.find(d=>['PREPARE_FOR_SUBMISSION','DEVELOPER_REJECTED','REJECTED','METADATA_REJECTED'].includes(d.state));
 if(!draft){
   const candidate=versions.data.find(v=>v.attributes.versionString==='1.1.4');if(candidate&&!['PREPARE_FOR_SUBMISSION','DEVELOPER_REJECTED','REJECTED','METADATA_REJECTED'].includes(candidate.attributes.appStoreState))throw Error('Candidate Apple version is not editable.');
   if(!candidate){const created=await request('POST','appStoreVersions',{data:{type:'appStoreVersions',attributes:{platform:'IOS',versionString:'1.1.4',releaseType:'MANUAL'},relationships:{app:{data:{type:'apps',id:app}}}}});report.draftVersionCreated=created.data.id;report.remoteChanges=true;fs.writeFileSync(path.join(OUT,'authorized-apple-draft-created.json'),JSON.stringify({at:new Date().toISOString(),id:created.data.id,version:'1.1.4',reviewSubmitted:false,releaseType:'MANUAL'},null,2));}
   const refreshed=await request('GET',`apps/${app}/appInfos?limit=200`);const info=refreshed.data.find(d=>['PREPARE_FOR_SUBMISSION','DEVELOPER_REJECTED','REJECTED','METADATA_REJECTED'].includes(d.attributes.appStoreState));if(!info)throw Error('No editable Apple app info; published listing left unchanged.');const r=await request('GET',`appInfos/${info.id}/ageRatingDeclaration`);draft={infoId:info.id,state:info.attributes.appStoreState,rating:r.data};
 }
 // Native product reviews accept purchased-customer comments after moderation:
 // User generated content must be declared even when moderated.
 // Explicit media, chat and unrestricted web remain undeclared because they are
 // not provided. The live documentary Didit service is now operational.
 const attributes={ageRatingOverrideV2:'EIGHTEEN_PLUS',userGeneratedContent:true,ageAssurance:true,matureOrSuggestiveThemes:'FREQUENT_OR_INTENSE'};
 const updated=await request('PATCH',`ageRatingDeclarations/${draft.rating.id}`,{data:{type:'ageRatingDeclarations',id:draft.rating.id,attributes}});if(updated.data.attributes.ageRatingOverrideV2!=='EIGHTEEN_PLUS')throw Error('Apple did not confirm18+ override.');
 const confirm=await request('GET',`appInfos/${draft.infoId}/ageRatingDeclaration`);if(confirm.data.attributes.ageRatingOverrideV2!=='EIGHTEEN_PLUS')throw Error('Apple18+ readback failed.');
 validateAgeReadback(draft.rating.attributes,confirm.data.attributes);
 const result={at:new Date().toISOString(),passed:true,version:'1.1.4',appInfoState:draft.state,override:'EIGHTEEN_PLUS',draftVersionCreated:report.draftVersionCreated||null,userGeneratedContentDeclared:true,otherQuestionnaireFieldsPreserved:true,ageAssuranceDeclared:true,appReviewSubmitted:false,publicRelease:false};fs.writeFileSync(path.join(OUT,'authorized-apple-age-result.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
}
if(require.main===module)run(process.argv.includes('--apply')).catch(e=>{console.error(e.message);process.exitCode=2;});
module.exports={client,run,validateAgeReadback};
