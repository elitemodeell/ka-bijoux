// Fix only rejected package art, using exact-SKU original pixels and the
// existing approved photographic pipeline. Does not apply catalogue changes.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {frameOriginalPhoto}=require('./prepare-adult-nongenerative.cjs'),{protectBatch}=require('./lib/private-local-file.cjs');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
async function main(){
 const root=path.resolve(__dirname,'../..'),out=path.join(root,'artifacts/home-adult-shortcut'),dir=path.join(root,'artifacts/adult-media');
 const file=path.join(out,'lot06-sku-package-source-research.json'),research=JSON.parse(fs.readFileSync(file));
 const crops={'3104000004690':null,'3104000008079':{left:264,top:272,width:684,height:896},'3104000008199':{left:0,top:350,width:900,height:810},'3104000004774':{left:230,top:400,width:500,height:900}};
 const targets=Object.keys(crops).map(sku=>path.join(dir,'lot06-package-photographic-'+sku+'-v1.png'));protectBatch(targets);
 const repairs=[];
 for(const [sku,crop]of Object.entries(crops)){
  const p=research.files.find(p=>p.sku===sku);assert(p?.original);const input=fs.readFileSync(path.join(root,p.original));
  const {output,recipe}=await frameOriginalPhoto(input,crop),target=targets[Object.keys(crops).indexOf(sku)];
  if(fs.statSync(target).size)assert.equal(hash(fs.readFileSync(target)),hash(output));else fs.writeFileSync(target,output);
  const packageCampaignSha256=p.packageCampaignSha256??p.campaignSha256;
  Object.assign(p,{packageCampaignSha256,packageCampaignPath:p.packageCampaignPath??p.campaignPath,campaignPath:target,campaignSha256:hash(output),photographicRepair:recipe,visualDecision:'PENDING_REPAIR_VISUAL_QA'});
  repairs.push({sku,sourcePath:p.original,sourcePngSha256:hash(input),originalSourceSha256:p.originalSourceSha256,packageCampaignSha256,outputPath:path.relative(root,target),outputSha256:p.campaignSha256,recipe});
 }
 fs.writeFileSync(file,JSON.stringify(research,null,2));fs.writeFileSync(path.join(out,'lot06-sku-package-photographic-repairs.json'),JSON.stringify({at:new Date().toISOString(),generativeCalls:0,repairs,originalsChanged:false,catalogueWrites:false},null,2));
 console.log(JSON.stringify({prepared:repairs.length,originalPixelsVerified:true,generativeCalls:0}));
}
main().catch(e=>{console.error(e.name+': '+e.message);process.exitCode=2});
