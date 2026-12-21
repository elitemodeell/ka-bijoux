const {client: appleClient}=require('./authorized-apple-age-rating.cjs');
const {client: playClient}=require('./official-google-play.cjs');
async function main(){
 const a=await appleClient();
 const [vs,b,ss]=await Promise.all([
  a('GET','apps/6798015933/appStoreVersions?limit=200'),
  a('GET','builds/ec97c4cc-04f3-4b0a-9aba-923356a13d50?include=app,preReleaseVersion'),
  a('GET','reviewSubmissions?filter[app]=6798015933&limit=200')]);
 console.log('APPLE',JSON.stringify({versions:vs.data.map(x=>({id:x.id,v:x.attributes.versionString,state:x.attributes.appStoreState,release:x.attributes.releaseType})),build:{id:b.data.id,n:b.data.attributes.version,state:b.data.attributes.processingState,app:b.data.relationships.app?.data?.id,pre:b.included?.find(x=>x.type==='preReleaseVersions')?.attributes.version},submissions:ss.data.map(x=>({id:x.id,state:x.attributes.state,submittedDate:x.attributes.submittedDate}))}));
 const old=vs.data.find(x=>x.attributes.versionString==='1.1.4');const [loc,review,attached]=await Promise.all([a('GET',`appStoreVersions/${old.id}/appStoreVersionLocalizations`),a('GET',`appStoreVersions/${old.id}/appStoreReviewDetail`),a('GET',`appStoreVersions/${old.id}/build`)]);
 console.log('APPLE_METADATA',JSON.stringify({localizations:loc.data.map(x=>({id:x.id,locale:x.attributes.locale,whatsNew:x.attributes.whatsNew,descriptionLength:x.attributes.description?.length})),review:{id:review.data.id,demo:review.data.attributes.demoAccountRequired,account:review.data.attributes.demoAccountName,contact:!!review.data.attributes.contactEmail,notesLength:review.data.attributes.notes?.length},oldBuild:attached.data.attributes.version}));
 const g=await playClient(),e=await g('POST','edits',{});
 try {const [p,i,bundles]=await Promise.all([g('GET',`edits/${e.id}/tracks/production`),g('GET',`edits/${e.id}/tracks/internal`),g('GET',`edits/${e.id}/bundles`)]);console.log('PLAY',JSON.stringify({production:p.releases?.map(x=>({codes:x.versionCodes,status:x.status,name:x.name})),internal:i.releases?.map(x=>({codes:x.versionCodes,status:x.status,name:x.name})),bundles:bundles.bundles?.map(x=>x.versionCode)}));}finally{await g('DELETE',`edits/${e.id}`)}
}
main().catch(e=>{console.error(e.stack);process.exitCode=2});
