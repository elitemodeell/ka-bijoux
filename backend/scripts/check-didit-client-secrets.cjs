const fs=require('node:fs'),path=require('node:path'),{parseEnv}=require('node:util');
const root=path.resolve(__dirname,'../..'),env=parseEnv(fs.readFileSync(path.join(root,'backend/.env.didit.local'),'utf8'));
const secrets=Object.entries(env).filter(([k,v])=>/API_KEY|WEBHOOK_SECRET/.test(k)&&v.length>=24).map(([,v])=>v);
let checked=0;
function walk(dir){if(!fs.existsSync(dir))return;for(const e of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,e.name);if(e.isDirectory()){if(!['node_modules','.git'].includes(e.name))walk(file);}else if(/\.(?:tsx?|jsx?|json|map|css|html|svg)$/.test(e.name)){
 const text=fs.readFileSync(file,'utf8');checked++;if(secrets.some(secret=>text.includes(secret)))throw Error('Didit secret found in client artifact: '+path.relative(root,file));
}}}
async function main(){
  for(const dir of ['mobile/app','mobile/components','mobile/services','mobile/hooks','mobile/lib','mobile/stores','backend/components','backend/public','backend/.next/static'])walk(path.join(root,dir));
  for(const route of ['/maioridade','/privacidade']){const response=await fetch('https://kabijoux.com.br'+route,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('Official public page unavailable');const text=await response.text();if(secrets.some(secret=>text.includes(secret)))throw Error('Didit secret found in public page');}
  const report={at:new Date().toISOString(),passed:true,clientFilesChecked:checked,publicPagesChecked:2,secretsInClient:false};
  fs.writeFileSync(path.join(root,'artifacts/home-adult-shortcut/didit-client-secret-check.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}
main().catch(error=>{console.error(error.message);process.exitCode=2;});
