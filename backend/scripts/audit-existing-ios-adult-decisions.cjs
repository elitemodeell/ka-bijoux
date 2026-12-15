// Read all existing adult review decisions; never approve from image QA alone.
const fs=require('node:fs'),path=require('node:path');
const {context}=require('./adult-commercial-context.cjs');
async function main(){const {root,out,db}=context();try{
 const products=await db.product.findMany({where:{OR:[{category:{is:{slug:'sex-shop'}}},{contentClassification:{in:['ADULT_PRODUCT','SEXUALLY_EXPLICIT']}}]},include:{category:true,subcategory:true,images:{select:{url:true}}}});
 const decisions=await db.adminAuditLog.findMany({where:{resourceId:{in:products.map(p=>p.id)},OR:[{action:{contains:'APP_STORE'}},{action:{contains:'APPROV'}},{action:{contains:'ADULT_WEB'}}]},select:{action:true,resourceId:true,createdAt:true},orderBy:{createdAt:'desc'},take:5000});
 const eligibleRecord=p=>p.active&&p.distributionChannels.includes('APP_STORE')&&p.appStoreStatus==='PLAY_ALLOWED'&&p.policyReviewStatus==='APPROVED'&&p.contentClassification==='ADULT_PRODUCT';
 const rows=products.map(p=>({id:p.id,sku:p.sku,name:p.name,existingIosApproval:p.distributionChannels.includes('APP_STORE')&&p.appStoreStatus==='PLAY_ALLOWED',saleEligible:eligibleRecord(p)&&p.publicationStatus==='PUBLISHED'&&p.purchaseMode!=='REVIEW'&&Number(p.price)>0&&p.stock>0&&eligibleRecord(p.category)&&(!p.subcategory||eligibleRecord(p.subcategory)),reviewStatus:p.policyReviewStatus,appStoreStatus:p.appStoreStatus,active:p.active,publicationStatus:p.publicationStatus,images:p.images.length}));
 const priorFiles=fs.readdirSync(out).filter(f=>/adult.*(?:review|readiness|manifest|gallery.*receipt).*\.json$/i.test(f));
 const prior=priorFiles.map(file=>{const d=JSON.parse(fs.readFileSync(path.join(out,file)));return {file,at:d.at??null,records:d.products?.length??null};});
 const report={at:new Date().toISOString(),readOnly:true,project:'sxohqngzypmxtmuulfoa',allAdultRecords:rows.length,existingIosApprovals:rows.filter(p=>p.existingIosApproval).length,saleEligible:rows.filter(p=>p.saleEligible).length,decisionCount:decisions.length,decisions,priorReviewFiles:prior,products:rows,approvalsChanged:0};
 fs.writeFileSync(path.join(out,'testflight-57-existing-product-decisions.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({reviewed:rows.length,priorReports:prior.length,decisionCount:decisions.length,existingIosApprovals:report.existingIosApprovals,eligible:report.saleEligible,changed:0}));
}finally{await db.$disconnect()}}
main().catch(e=>{console.error(e.name);process.exitCode=2});
