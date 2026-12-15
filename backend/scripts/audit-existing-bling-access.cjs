// Read-only KA-only inventory. Print presence and expiry, never credential values.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{parseEnv}=require('node:util');
const {context}=require('./adult-commercial-context.cjs');
const {readCurrentVercel}=require('./current-vercel-readonly.cjs');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
async function main(){const {root,out,db}=context();try{
 const files=['.env.local','backend/.env','backend/.env.local','backend/.env.vercel-production.local','backend/.env.bling.local'];
 const local=files.filter(f=>fs.existsSync(path.join(root,f))).map(file=>{const env=parseEnv(fs.readFileSync(path.join(root,file),'utf8'));return {file,keys:Object.entries(env).filter(([k])=>/^BLING_/i.test(k)).map(([name,value])=>({name,configured:!!value.trim(),...(name==='BLING_CLIENT_ID'&&value.trim()?{identityFingerprint:sha(value.trim())}:{})}))}});
 const vault=path.join(root,'backend/.secrets/bling-oauth.json'),hasVault=fs.existsSync(vault);let vaultMetadata={exists:hasVault};if(hasVault){const v=JSON.parse(fs.readFileSync(vault,'utf8'));vaultMetadata={exists:true,accessTokenPresent:!!v.access_token,refreshTokenPresent:!!v.refresh_token,expiresAt:Number.isFinite(v.expires_at)?new Date(v.expires_at).toISOString():null};}
 const remote=await readCurrentVercel();if(remote.project.id!=='prj_WZUX6Kg54AnzPuwBHdWzoKyqaDKG'||remote.project.accountId!=='team_9zGr0r3P83YZSymFbOArk88A')throw Error('Official KA project mismatch');
 const variables=await remote.get(`/v10/projects/${remote.project.id}/env`),remoteKeys=(variables.envs??[]).filter(v=>/^BLING_/i.test(v.key)).map(v=>({name:v.key,targets:v.target,type:v.type}));
 const tables=await db.$queryRawUnsafe("SELECT table_schema,table_name,column_name FROM information_schema.columns WHERE table_schema NOT IN ('pg_catalog','information_schema','auth','storage','realtime','extensions','graphql','graphql_public','vault','supabase_functions') AND (table_name ~* '(bling|integration|oauth|credential|secret)' OR column_name ~* '(bling|oauth|refresh.?token|client.?secret)') ORDER BY table_schema,table_name,column_name");
 const report={at:new Date().toISOString(),readOnly:true,project:remote.project.id,team:remote.project.accountId,supabase:'sxohqngzypmxtmuulfoa',existingApplicationDocumented:'Exportar Produtos',existingDocumentation:'backend/docs/BLING_LOCAL_OAUTH.md',existingOAuthClient:'backend/scripts/lib/bling-oauth-client.cjs',local,processKeys:Object.keys(process.env).filter(k=>/^BLING_/i.test(k)).map(name=>({name,configured:!!process.env[name]?.trim()})),tokenStore:vaultMetadata,vercelBlingKeysAllTargets:remoteKeys,possibleDatabaseBindings:tables,newAppCreated:false,credentialsChanged:false};
 fs.writeFileSync(path.join(out,'existing-bling-access-audit.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await db.$disconnect()}}
main().catch(e=>{console.error('KA existing access audit stopped: '+e.name);process.exitCode=2});
