const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript'),assert=require('node:assert/strict');
const {requireConfig}=require('./bling-oauth-client.cjs');
async function reader(ctx){const {root,env,db}=ctx,config=requireConfig(),key=JSON.parse(fs.readFileSync(path.join(root,'backend/.secrets/bling-runtime-key.json')));assert.equal(key.project,'sxohqngzypmxtmuulfoa');
 const filename=path.join(root,'backend/lib/bling-oauth.ts'),mod=new Module(filename);mod.filename=filename;mod.paths=Module._nodeModulePaths(path.dirname(filename));const original=mod.require.bind(mod);mod.require=k=>k==='./prisma'?{prisma:db}:original(k);mod._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,filename);
 const token=await mod.exports.getBlingAccessToken({BLING_CLIENT_ID:config.clientId,BLING_CLIENT_SECRET:config.clientSecret,BLING_TOKEN_ENCRYPTION_KEY:key.key,DATABASE_URL:env.DATABASE_URL});
 return async route=>{assert(/^\/produtos(?:\?|\/\d+$)/.test(route));for(let attempt=0;attempt<4;attempt++){const r=await fetch('https://api.bling.com.br/Api/v3'+route,{headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(25000)});if(r.status===429){await new Promise(resolve=>setTimeout(resolve,1200*(attempt+1)));continue}if(!r.ok)throw Error('ERP HTTP '+r.status);return (await r.json()).data}throw Error('ERP rate limit')};
}
module.exports={reader};
