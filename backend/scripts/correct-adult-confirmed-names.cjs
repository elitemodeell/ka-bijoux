// Three spelling corrections proved by the exact SKU and original package.
// No slug, stock, price, visibility, classification or approval changes.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {context}=require('./adult-commercial-context.cjs'),{protect}=require('./lib/private-local-file.cjs');
const corrections={'3104000004708':'Janumete Gel','3104000004722':'Come Anel Gel','3104000004726':'Amoxsex Gel'};
function unchanged(p){const {name,updatedAt,...rest}=p;return JSON.stringify(rest)}
async function main(){const {root,out,db}=context(),apply=process.argv.includes('--apply-confirmed-names'),inventory=JSON.parse(fs.readFileSync(path.join(out,'adult-image-source-inventory.json'))),images=JSON.parse(fs.readFileSync(path.join(out,'adult-image-private-staging-receipt.json'))),rows=[];
 try{
 for(const [sku,name]of Object.entries(corrections)){const source=inventory.products.find(p=>p.sku===sku),image=images.products.find(p=>p.sku===sku);assert(source?.format==='S'&&source.status==='REFERENCE_AVAILABLE'&&image?.galleryApplied);const before=await db.product.findUniqueOrThrow({where:{id:source.productId}});assert.equal(before.sku,sku);assert(!before.blingId||before.blingId===source.blingId,'Conflicting ERP identity');assert.equal(before.active,false);assert.equal(before.publicationStatus,'HIDDEN');rows.push({sku,productId:before.id,before:before.name,after:name,blingId:source.blingId,sourceName:source.erpName,originalPhotoSha256:JSON.parse(fs.readFileSync(path.join(out,'adult-image-correction-manifest.json'))).products.find(a=>a.sku===sku).originalSha256});
 if(!apply||before.name===name)continue;const file=path.join(root,'artifacts/adult-media',`name-before-${sku}.json`);if(!fs.existsSync(file)){protect(file);fs.writeFileSync(file,JSON.stringify(before));}
 await db.$transaction(async tx=>{const changed=await tx.product.updateMany({where:{id:before.id,updatedAt:before.updatedAt,name:before.name,active:false,publicationStatus:'HIDDEN'},data:{name}});assert.equal(changed.count,1);const after=await tx.product.findUniqueOrThrow({where:{id:before.id}});assert.equal(after.name,name);assert.equal(unchanged(after),unchanged(before),'Non-name field changed');await tx.adminAuditLog.create({data:{action:'ADULT_CONFIRMED_NAME_CORRECTION',resource:'PRODUCT',resourceId:before.id,metadata:{operator:'Codex — original package and exact SKU comparison',...rows.at(-1),saleReleased:false,pricesChanged:false,stockChanged:false,approvalsChanged:false,slugChanged:false}}});});
 }
 fs.writeFileSync(path.join(out,apply?'adult-confirmed-name-corrections.json':'adult-confirmed-name-plan.json'),JSON.stringify({at:new Date().toISOString(),apply,products:rows,saleReleased:false,commercialRulesChanged:false},null,2));console.log(JSON.stringify({apply,confirmedNames:rows.length,nonNameFieldsPreserved:true}));
 }finally{await db.$disconnect()}
}
main().catch(e=>{console.error('Confirmed spelling correction stopped: '+e.name);process.exitCode=2});
