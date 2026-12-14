// Read only the identity from the browser login and the existing KA project.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {PROJECT,TEAM}=require('./current-vercel-readonly.cjs');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'artifacts/home-adult-shortcut');
async function auditBrowserAccount(){
 const location=[process.env.LOCALAPPDATA,process.env.APPDATA].filter(Boolean).map(base=>path.join(base,'com.vercel.cli/Data/auth.json')).find(file=>fs.existsSync(file));
 assert(location,'Existing CLI login missing');const auth=JSON.parse(fs.readFileSync(location));assert(auth.token,'CLI token missing');
 const report={at:new Date().toISOString(),readOnly:true,project:PROJECT,team:TEAM,environmentTokenPresent:!!process.env.VERCEL_TOKEN,environmentTokenMatchesBrowserLogin:process.env.VERCEL_TOKEN?process.env.VERCEL_TOKEN===auth.token:null,identity:null,checks:[],authorized:false};
 for(const endpoint of ['/v2/user',`/v2/teams/${TEAM}`,`/v9/projects/${PROJECT}?teamId=${TEAM}`]){
  try{const response=await fetch('https://api.vercel.com'+endpoint,{headers:{Authorization:`Bearer ${auth.token}`},redirect:'error',signal:AbortSignal.timeout(15000)});const body=await response.json();
   const check={endpoint,status:response.status};
   if(!response.ok)check.code=/^[a-zA-Z0-9_-]{1,80}$/.test(body.error?.code||'')?body.error.code:'unavailable';
   else if(endpoint==='/v2/user'){report.identity={id:body.user.id,username:body.user.username,email:body.user.email};check.matched=!auth.userId||auth.userId===body.user.id;}
   else if(endpoint.startsWith('/v2/teams')){check.team={id:body.id,slug:body.slug,role:body.membership?.role};check.matched=body.id===TEAM&&body.slug==='elite-modell-s-projects';}
   else{check.project={id:body.id,name:body.name,accountId:body.accountId,rootDirectory:body.rootDirectory};check.matched=body.id===PROJECT&&body.name==='ka-bijoux-backend'&&body.accountId===TEAM&&body.rootDirectory==='backend';}
   report.checks.push(check);
  }catch(e){report.checks.push({endpoint,error:e.name});}
 }
 report.authorized=report.checks.every(row=>row.status===200&&row.matched===true)&&report.environmentTokenMatchesBrowserLogin!==false;
 fs.writeFileSync(path.join(out,'storefront-browser-account-check.json'),JSON.stringify(report,null,2));return report;
}
if(require.main===module)auditBrowserAccount().then(report=>{console.log(JSON.stringify(report));if(!report.authorized)process.exitCode=2}).catch(()=>{console.error('Official browser login identity audit failed; credentials suppressed.');process.exitCode=2;});
module.exports={auditBrowserAccount};
