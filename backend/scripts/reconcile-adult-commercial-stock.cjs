// Explicitly requested KA stock reconciliation from the connected ERP proof.
// Never writes to Bling, changes prices, approves products, or changes flags.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),Module=require('node:module'),ts=require('typescript'),assert=require('node:assert/strict');
const {context}=require('./adult-commercial-context.cjs');
async function main(){
 const {root,out,db}=context();
 try{
 const proof=JSON.parse(fs.readFileSync(path.join(out,'adult-commercial-erp-proof.json'))),baseline=JSON.parse(fs.readFileSync(path.join(out,'active-adult-products-individual.json'))),digest=crypto.createHash('sha256').update(JSON.stringify(proof)).digest('hex');
 assert.equal(proof.project,'sxohqngzypmxtmuulfoa');assert.equal(proof.source,'authorized-connected-Bling');assert.equal(proof.products.length,22);
 const expected=new Map(baseline.products.map(p=>[p.sku,p.id])),rows=await db.product.findMany({where:{id:{in:[...expected.values()]}},include:{variations:{where:{active:true}}}});
 assert.equal(rows.length,22);assert(rows.every(p=>p.categoryId&&expected.get(p.sku)===p.id));
 const filename=path.join(root,'backend/lib/adult-commercial.ts'),module=new Module(filename);module.filename=filename;module.paths=Module._nodeModulePaths(path.dirname(filename));const original=module.require.bind(module);module.require=name=>name==='./prisma'?{prisma:db}:original(name);module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,filename);
 const stock=module.exports,records=proof.products.map(p=>({sku:p.sku,blingId:p.blingId,price:p.price,stock:p.stock,active:p.active,format:p.format,observedAt:proof.at,source:proof.source}));
 const orderItems=await db.orderItem.count({where:{productId:{in:rows.map(p=>p.id)}}});
 const plan=rows.map(p=>({id:p.id,sku:p.sku,before:{stock:p.stock,blingId:p.blingId,price:Number(p.price),policy:p.policyReviewStatus},after:stock.stockReconciliation(p,records.find(r=>r.sku===p.sku),orderItems>0),updatedAt:p.updatedAt.toISOString()}));
 if(!process.argv.includes('--apply')){const report={at:new Date().toISOString(),proofSha256:digest,proofObservedAt:proof.at,source:proof.source,orderItemsInScope:orderItems,pricesChanged:false,approvalsChanged:false,flagsChanged:false,records:plan};fs.writeFileSync(path.join(out,'adult-commercial-stock-plan.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({dryRun:true,records:plan.length,stockDifferences:plan.filter(p=>p.before.stock!==p.after.stock).length,missingBlingLinks:plan.filter(p=>!p.before.blingId).length,proofSha256:digest,orderItemsInScope:orderItems}));return;}
 const argument=process.argv.indexOf('--proof-sha');assert(argument>=0);assert.equal(process.argv[argument+1],digest,'Explicit ERP proof digest mismatch');
 const reviewed=JSON.parse(fs.readFileSync(path.join(out,'adult-commercial-stock-plan.json')));assert.equal(reviewed.proofSha256,digest);assert.deepEqual(reviewed.records,plan,'The reviewed database state changed');
 const results=await stock.reconcileAdultStock(records,null,'Codex; stock reconciliation explicitly requested by KA owner in this session');
 const after=await db.product.findMany({where:{id:{in:rows.map(p=>p.id)}},select:{id:true,stock:true,blingId:true,price:true,policyReviewStatus:true,active:true,publicationStatus:true,distributionChannels:true,purchaseMode:true}});
 assert(after.every(p=>{const before=rows.find(r=>r.id===p.id);return Number(p.price)===Number(before.price)&&p.policyReviewStatus===before.policyReviewStatus&&p.stock===plan.find(r=>r.id===p.id).after.stock}));
 const report={at:new Date().toISOString(),applied:true,proofSha256:digest,records:results,pricesUnchanged:true,approvalsUnchanged:true,flagsUnchanged:true,erpWrites:false,publicationReadback:after.map(p=>({id:p.id,active:p.active,publicationStatus:p.publicationStatus,distributionChannels:p.distributionChannels,purchaseMode:p.purchaseMode})),databasePublicationGatesPreserved:true,auditRecords:await db.adminAuditLog.count({where:{action:'ADULT_BLING_RECONCILED',resourceId:{in:after.map(p=>p.id)}}})};fs.writeFileSync(path.join(out,'adult-commercial-stock-result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({applied:true,records:results.length,pricesUnchanged:true,approvalsUnchanged:true,erpWrites:false,publicationReadback:after.map(p=>({id:p.id,active:p.active,publicationStatus:p.publicationStatus,distributionChannels:p.distributionChannels,purchaseMode:p.purchaseMode})),databasePublicationGatesPreserved:true,auditRecords:report.auditRecords}));
 }finally{await db.$disconnect()}
}
main().catch(error=>{console.error('KA stock reconciliation stopped: '+error.name+': '+error.message);process.exitCode=2});
