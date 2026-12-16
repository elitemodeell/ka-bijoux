// Restore the original repository's Sao Paulo setting in this exact existing
// project's Fluid region config. No project creation, environment/key change.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {readCurrentVercel,PROJECT,TEAM}=require('./current-vercel-readonly.cjs');
async function main(){
 const root=path.resolve(__dirname,'../..'),config=JSON.parse(fs.readFileSync(path.join(root,'backend/vercel.json')));
 assert.deepEqual(config.regions,['gru1']);
 const identity=await require('./verify-storefront-vercel-account.cjs').auditBrowserAccount();assert(identity.authorized);
 const before=await readCurrentVercel();assert.equal(before.project.id,PROJECT);assert.equal(before.project.accountId,TEAM);assert.equal(before.project.name,'ka-bijoux-backend');
 assert.equal(before.environment.SUPABASE_URL||before.environment.NEXT_PUBLIC_SUPABASE_URL,'https://sxohqngzypmxtmuulfoa.supabase.co');
 const from={legacy:before.project.serverlessFunctionRegion,fluid:before.project.resourceConfig?.functionDefaultRegions};
 assert(['iad1','gru1'].includes(from.legacy));assert(from.fluid?.length===1&&['iad1','gru1'].includes(from.fluid[0]));
 if(!process.argv.includes('--apply')){console.log(JSON.stringify({project:PROJECT,from,to:['gru1'],applied:false}));return;}
 if(from.fluid[0]!=='gru1')await require('./official-vercel-write.cjs').officialVercelWriter()(`/v9/projects/${PROJECT}`,{method:'PATCH',body:{resourceConfig:{functionDefaultRegions:['gru1']}},headers:{'Content-Type':'application/json'}});
 const after=await readCurrentVercel();assert.deepEqual(after.project.resourceConfig.functionDefaultRegions,['gru1']);
 const otherConfig=value=>Object.fromEntries(Object.entries(value).filter(([k])=>k!=='functionDefaultRegions'));
 assert.deepEqual(otherConfig(after.project.resourceConfig),otherConfig(before.project.resourceConfig));
 assert.equal(after.alias.deploymentId,before.alias.deploymentId);assert.deepEqual(after.environment,before.environment);assert.deepEqual(after.productionKeys,before.productionKeys);
 const report={at:new Date().toISOString(),project:PROJECT,team:TEAM,from,to:{legacy:after.project.serverlessFunctionRegion,fluid:['gru1']},applied:true,existingRepositoryConfiguration:true,environmentAndCredentialsChanged:false,otherComputeConfigurationChanged:false,liveDeploymentChanged:false,requiresNewDeployment:true};
 fs.writeFileSync(path.join(root,'artifacts/home-adult-shortcut/storefront-region-alignment.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}
main().catch(e=>{console.error(e.name+': '+e.message);process.exitCode=2});
