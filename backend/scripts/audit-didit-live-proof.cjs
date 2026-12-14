// Read-only proof audit. No identity reports, IDs, photos or DOB are saved/logged.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),crypto=require('node:crypto');
const {parseEnv}=require('node:util');
const {readCurrentVercel}=require('./current-vercel-readonly.cjs');
const {PrismaClient}=require('@prisma/client');
const root=path.resolve(__dirname,'../..'),output=path.join(root,'artifacts/home-adult-shortcut');
let stage='configuration';
async function main(){
  const localCredentials = process.argv.includes("--local-credentials");
  const remote = localCredentials
    ? { environment: parseEnv(fs.readFileSync(path.join(root,"backend/.env.didit.local"),"utf8")) }
    : await readCurrentVercel();
  if (localCredentials && (remote.environment.DIDIT_APPLICATION_ID !== "ce89e5bd-d8a8-4689-a14f-6270c24abfbf" || remote.environment.AGE_PUBLIC_ORIGIN !== "https://kabijoux.com.br")) throw Error("Official Live credential identity mismatch");
  // Vercel deliberately does not export sensitive variables. Reuse only the
  // existing official backend credential, and validate its project before SQL.
  const local=parseEnv(fs.readFileSync(path.join(root,'backend/.env'),'utf8'));
  const url=new URL(remote.environment.DATABASE_URL||local.DATABASE_URL);
  if(!(url.hostname==='db.sxohqngzypmxtmuulfoa.supabase.co'||(url.hostname.endsWith('.pooler.supabase.com')&&decodeURIComponent(url.username)==='postgres.sxohqngzypmxtmuulfoa')))throw Error('Official database identity mismatch');
  url.searchParams.set('connection_limit','1');url.searchParams.set('pool_timeout','10');
  const db=new PrismaClient({datasources:{db:{url:url.href}},log:[]});
  try{
    stage='database-read';
    const grouped=await db.ageVerification.groupBy({by:['status'],where:{provider:'didit'},_count:{_all:true}});
    const evidence=await db.ageVerification.findMany({where:{provider:'didit',policyVersion:'2026-12-didit-document-v1',status:'VERIFIED'},take:10,orderBy:{verifiedAt:'desc'},select:{customerId:true,currentAttemptId:true,verifiedAt:true,validUntil:true,revokedAt:true}});
    for(const name of ['DIDIT_API_KEY','DIDIT_WEBHOOK_SECRET','DIDIT_APPLICATION_ID','DIDIT_WORKFLOW_ID','AGE_PUBLIC_ORIGIN'])process.env[name]=remote.environment[name];
    stage='validator-load';
    const filename=path.join(root,'backend/lib/age-verification/didit.ts'),mod=new Module(filename);mod.filename=filename;mod.paths=Module._nodeModulePaths(path.dirname(filename));
    const ts=require('typescript');mod._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,filename);
    let verified=0,webhooks=0;
    for(const row of evidence){
      if(!row.currentAttemptId||row.revokedAt||!row.verifiedAt||!row.validUntil||row.validUntil<=new Date())continue;
      const attempt=await db.ageVerificationAttempt.findUnique({where:{id:row.currentAttemptId},select:{id:true,customerId:true,provider:true,providerSessionId:true,nonceHash:true,status:true}});
      if(!attempt?.providerSessionId||attempt.customerId!==row.customerId||attempt.provider!=='didit'||attempt.status!=='VERIFIED')continue;
      stage='provider-reconciliation';
      const decision=await mod.exports.retrieveDiditDecision(attempt.providerSessionId);
      if(decision.state==='VERIFIED'&&decision.attemptId===attempt.id&&crypto.createHash('sha256').update(decision.nonce).digest('hex')===attempt.nonceHash){
        verified++;
        const response=await fetch(`https://verification.didit.me/v3/session/${attempt.providerSessionId}/webhooks/`,{headers:{'x-api-key':process.env.DIDIT_API_KEY},redirect:'error',signal:AbortSignal.timeout(15000)});
        if(!response.ok)throw Error('Live webhook receipt unavailable');
        const deliveries=await response.json();if(!Array.isArray(deliveries))throw Error('Invalid delivery receipt');
        if(deliveries.some(item=>{
          if(item.session_id!==attempt.providerSessionId||item.request_url!=='https://kabijoux.com.br/api/webhooks/age-verification'||!Number.isInteger(item.response_status)||item.response_status<200||item.response_status>=300||item.status!=='Approved')return false;
          try{const envelope=JSON.parse(item.request_body);return envelope.environment==='live'&&envelope.application_id===process.env.DIDIT_APPLICATION_ID&&envelope.session_id===attempt.providerSessionId&&envelope.sandbox_scenario==null;}catch{return false;}
        }))webhooks++;
      }
    }
    const report={at:new Date().toISOString(),readOnly:true,organization:'KA Bijoux',application:process.env.DIDIT_APPLICATION_ID,environment:'live',configurationSource:localCredentials?'existing-official-local-backend-credentials':'official-vercel-environment',states:Object.fromEntries(grouped.map(x=>[x.status,x._count._all])),freshDocumentaryProofsValidated:verified,realDocumentaryChallengeCompleted:verified>0,liveWebhookConfirmed:webhooks>0,adultCatalogueEnabled:localCredentials?null:remote.environment.ADULT_CATALOG_ENABLED==='true',privateMediaReady:localCredentials?null:remote.environment.ADULT_MEDIA_PRIVATE_READY==='true',personalDataStoredInReport:false};
    fs.writeFileSync(path.join(output,'didit-live-proof-audit.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
  }finally{await db.$disconnect();}
}
main().catch(error=>{console.error(JSON.stringify({error:'Live proof audit failed; private details suppressed',stage,type:error?.constructor?.name,code:/^[A-Z_0-9]{1,40}$/.test(error?.code||'')?error.code:undefined}));process.exitCode=2;});
