// Individual, read-only commercial readiness audit of the existing active SKUs.
// Never downloads media, changes a price/stock/review, or grants a release.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript'),{parseEnv}=require('node:util');
const {PrismaClient}=require('@prisma/client');
const root=path.resolve(__dirname,'../..'),backend=path.join(root,'backend'),out=path.join(root,'artifacts/home-adult-shortcut');
function loadEligibility(){
 const resolve=Module._resolveFilename;Module._resolveFilename=function(name,parent,...args){return resolve.call(this,name.startsWith('@/')?path.join(backend,name.slice(2)):name,parent,...args)};
 require.extensions['.ts']=(module,file)=>module._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,file);
 return require('../lib/catalog-storefront-eligibility.ts');
}
async function main(){
 const snapshot=JSON.parse(fs.readFileSync(path.join(out,'adult-storefront-audit.json'))),currentErp=path.join(out,'active-adult-bling-current.json'),erp=JSON.parse(fs.readFileSync(fs.existsSync(currentErp)?currentErp:path.join(out,'adult-bling-live-audit.json')));
 if(snapshot.databaseProject!=='sxohqngzypmxtmuulfoa'||!erp.accountCatalogueIdentityConfirmed)throw Error('Official catalogue audit identity mismatch');
 const url=new URL(parseEnv(fs.readFileSync(path.join(backend,'.env'),'utf8')).DATABASE_URL);
 if(!(url.hostname==='db.sxohqngzypmxtmuulfoa.supabase.co'||url.hostname.endsWith('.pooler.supabase.com')&&decodeURIComponent(url.username)==='postgres.sxohqngzypmxtmuulfoa'))throw Error('KA database mismatch');
 url.searchParams.set('connection_limit','1');const db=new PrismaClient({datasources:{db:{url:url.href}},log:[]}),{saleReadyProduct}=loadEligibility();
 try{
 const ids=snapshot.products.filter(p=>p.active).map(p=>p.id),byId=new Map(snapshot.products.map(p=>[p.id,p])),erpById=new Map(erp.products.map(p=>[p.id,p]));
 const rows=await db.product.findMany({where:{id:{in:ids}},include:{category:true,subcategory:true,images:{orderBy:{order:'asc'}},variations:{where:{active:true}}}});
 const products=rows.map(p=>{
  const previous=byId.get(p.id),live=erpById.get(p.id),human=[],technical=[],commercial=[];
  if(p.policyReviewStatus!=='APPROVED')human.push('PRODUCT_'+p.policyReviewStatus);
  for(const [label,c]of [['CATEGORY',p.category],['SUBCATEGORY',p.subcategory]])if(c&&c.policyReviewStatus!=='APPROVED')human.push(label+'_'+c.policyReviewStatus);
  if(p.purchaseMode==='REVIEW')human.push('PURCHASE_MODE_REVIEW');
  if(!previous.allMediaPrivateAndRetired)technical.push('PRIVATE_MEDIA_INCOMPLETE');
  if(!p.distributionChannels.includes('WEB_FULL'))human.push('WEB_CHANNEL_NOT_AUTHORIZED');
  if(!live?.found)commercial.push('LIVE_ERP_PRODUCT_MISSING');else{
   if(!live.erpActive)commercial.push('LIVE_ERP_INACTIVE');if(!(live.erpStock>0))commercial.push('LIVE_ERP_NO_STOCK');
   if(!live.priceMatches)commercial.push('LIVE_ERP_PRICE_MISMATCH');if(live.databaseStock!==live.erpStock)commercial.push('ERP_STOCK_RECONCILIATION_REQUIRED');
  }
  const sale=saleReadyProduct(p);if(!sale)commercial.push('EXISTING_SALE_READY_VALIDATION_FAILED');
  if(['weight','height','width','length'].some(key=>!(Number(p[key])>0)))commercial.push('SHIPPING_DIMENSIONS_INCOMPLETE');
  if(!p.description?.trim())human.push('DESCRIPTION_REVIEW_REQUIRED');
  return {id:p.id,sku:p.sku,name:p.name,slug:p.slug,price:Number(p.price),databaseStock:p.stock,erpStock:live?.erpStock??null,erpPrice:live?.erpPrice??null,priceMatches:live?.priceMatches??false,erpObservedAt:erp.at,category:p.category.slug,subcategory:p.subcategory?.slug??null,policyReviewStatus:p.policyReviewStatus,categoryReview:p.category.policyReviewStatus,subcategoryReview:p.subcategory?.policyReviewStatus??null,purchaseMode:p.purchaseMode,allMediaPrivateAndRetired:previous.allMediaPrivateAndRetired,imageReferences:previous.imageReferences,saleReadyAgainstExistingSnapshot:!!sale,saleReadyStock:sale?.stock??0,technicalBlockers:technical,humanReviewBlockers:human,commercialBlockers:commercial,globalReleaseRequired:['ADULT_CATALOG_ENABLED','ADULT_MEDIA_PRIVATE_READY'],available:false,visualApprovalPerformed:false};
 });
 const report={at:new Date().toISOString(),readOnly:true,databaseProject:snapshot.databaseProject,activeProducts:products.length,available:0,privateMediaReady:products.filter(p=>p.allMediaPrivateAndRetired).length,technicalRepairsRequired:products.filter(p=>p.technicalBlockers.length).length,products,changesMade:false};
 fs.writeFileSync(path.join(out,'active-adult-products-individual.json'),JSON.stringify(report,null,2));
 const lines=['# Revisão individual dos produtos +18 ativos','',`Consulta: ${report.at}. Nenhum preço, estoque, imagem, revisão ou flag foi alterado.`, '', 'Todos continuam bloqueados até aprovação humana e liberação comercial explícita. A prova Didit não aprova produtos. Os saldos do Bling refletem a consulta indicada em cada registro; não foram sincronizados automaticamente.', '', '| SKU | Produto | Preço original | Saldo BD/Bling | Imagem privada | Bloqueios individuais |','| --- | --- | ---: | ---: | --- | --- |',...products.map(p=>`| ${p.sku} | ${p.name.replace(/\|/g,'/')} | ${p.price.toFixed(2)} | ${p.databaseStock}/${p.erpStock??'?'} | ${p.allMediaPrivateAndRetired?'Pronta':'Pendente'} | ${[...p.humanReviewBlockers,...p.technicalBlockers,...p.commercialBlockers].join('; ')} |`),'','`PRODUCT_REVIEW_REQUIRED`: decisão visual/política do produto; `CATEGORY_BLOCKED` / `SUBCATEGORY_BLOCKED`: aprovação das categorias; `ERP_STOCK_RECONCILIATION_REQUIRED`: conciliar divergência sem fabricar saldo; `LIVE_ERP_NO_STOCK`: sem venda enquanto o ERP não tiver estoque; `PURCHASE_MODE_REVIEW`: cadastro de compra depende de revisão. A disponibilidade também permanece fechada pelas duas flags comerciais existentes.'];
 fs.writeFileSync(path.join(out,'ACTIVE_ADULT_PRODUCTS_REVIEW.md'),lines.join('\n')+'\n');console.log(JSON.stringify({activeProducts:products.length,available:0,privateMediaReady:report.privateMediaReady,technicalRepairsRequired:report.technicalRepairsRequired,stockReconciliation:products.filter(p=>p.commercialBlockers.includes('ERP_STOCK_RECONCILIATION_REQUIRED')).length,liveNoStock:products.filter(p=>p.commercialBlockers.includes('LIVE_ERP_NO_STOCK')).length,saleReadyValidationFailed:products.filter(p=>!p.saleReadyAgainstExistingSnapshot).length,changesMade:false}));
 }finally{await db.$disconnect()}
}
main().catch(e=>{console.error('Individual KA product audit failed: '+e.name);process.exitCode=2});
