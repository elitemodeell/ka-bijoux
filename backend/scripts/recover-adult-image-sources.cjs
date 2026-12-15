// Read-only discovery across the existing KA evidence. Never infer SKU from
// visual similarity; original references and generated art remain distinct.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {protect}=require('./lib/private-local-file.cjs');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'artifacts/home-adult-shortcut'),dir=path.join(root,'artifacts/adult-media');
const inventory=JSON.parse(fs.readFileSync(path.join(out,'adult-image-source-inventory.json'))),pending=inventory.products.filter(p=>p.status==='BLOCKED');
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const byId=new Map(pending.map(p=>[p.productId,p])),bySku=new Map(pending.filter(p=>p.sku).map(p=>[p.sku,p])),byBling=new Map(pending.filter(p=>p.blingId).map(p=>[p.blingId,p])),byName=new Map(pending.map(p=>[normalize(p.name),p]));
const found=new Map(pending.map(p=>[p.productId,[]]));let files=0,objects=0;
function urlsIn(value,trail='',depth=0){if(depth>7)return[];if(typeof value==='string')return /^https?:\/\/|^\/?(?:uploads|catalog-work|fotografias)\//.test(value)?[{field:trail,value}]:[];if(!value||typeof value!=='object')return[];return Object.entries(value).filter(([k])=>!['queries','candidates'].includes(k)).flatMap(([k,v])=>urlsIn(v,trail?trail+'.'+k:k,depth+1));}
function visit(value,file,pointer='',depth=0){if(!value||typeof value!=='object'||depth>28)return;if(!Array.isArray(value)){
 objects++;const matches=new Map();for(const key of ['id','productId','product_id','resourceId']){const p=byId.get(String(value[key]??''));if(p)matches.set(p.productId,'EXACT_LOCAL_ID');}
 for(const key of ['sku','codigo']){const p=bySku.get(String(value[key]??''));if(p)matches.set(p.productId,'EXACT_SKU');}
 for(const key of ['id','blingId','idBling','erpId']){const p=byBling.get(String(value[key]??''));if(p)matches.set(p.productId,'EXACT_ERP_ID');}
 const named=byName.get(normalize(value.name??value.nome));if(named&&!matches.has(named.productId))matches.set(named.productId,'EXACT_NAME_CANDIDATE_ONLY');
 for(const [id,identity]of matches){const urls=urlsIn(value);if(urls.length||['id','sku','codigo','blingId'].some(k=>value[k]))found.get(id).push({file,pointer,identity,id:value.id??null,productId:value.productId??value.product_id??null,sku:value.sku??value.codigo??null,blingId:value.blingId??value.idBling??null,name:value.name??value.nome??null,fields:Object.keys(value),originalReference:value.originalReference??null,photoOriginalUrl:value.photoOriginalUrl??null,photoEvidence:value.photoEvidence??null,hasReference:value.hasReference??null,urls:urls.slice(0,60)});}
 }
 for(const [k,v]of Object.entries(value))if(v&&typeof v==='object')visit(v,file,pointer+'/'+k,depth+1);
}
function walk(folder){for(const e of fs.readdirSync(folder,{withFileTypes:true})){if(['browser-profile','node_modules','.next','.secrets','database-backups'].includes(e.name))continue;const full=path.join(folder,e.name);if(e.isDirectory())walk(full);else if(e.isFile()&&/\.json$/i.test(e.name)&&fs.statSync(full).size<25000000&&!/adult[-_]source[-_]recovery|ADULT_ERP_IMAGE_SOURCES_PRIVATE|adult-image-delivery|adult-image-source-inventory|adult-image-missing-sku-resolution|adult-image-security-tests|adult-image-generation-blocks/i.test(e.name)){files++;try{visit(JSON.parse(fs.readFileSync(full,'utf8').replace(/^\uFEFF/,'')),path.relative(root,full).replaceAll('\\','/'));}catch{}}}}
for(const folder of ['backend/data','artifacts','tmp'])if(fs.existsSync(path.join(root,folder)))walk(path.join(root,folder));
const rows=pending.map(p=>({...p,evidence:found.get(p.productId)})),privateFile=path.join(dir,'ADULT_SOURCE_RECOVERY_PRIVATE.json');protect(privateFile);fs.writeFileSync(privateFile,JSON.stringify({at:new Date().toISOString(),project:inventory.project,files,objects,products:rows}));
const safe=rows.map(p=>({productId:p.productId,sku:p.sku,name:p.name,evidenceCount:p.evidence.length,exactIdentityRecords:p.evidence.filter(e=>e.identity!=='EXACT_NAME_CANDIDATE_ONLY').length,originalReferenceRecords:p.evidence.filter(e=>e.originalReference||e.photoOriginalUrl).length,originalReferenceFiles:[...new Set(p.evidence.filter(e=>e.originalReference||e.photoOriginalUrl).map(e=>e.file))],urlFields:[...new Set(p.evidence.flatMap(e=>e.urls.map(u=>u.field)))].slice(0,15)}));
fs.writeFileSync(path.join(out,'adult-source-recovery-index.json'),JSON.stringify({at:new Date().toISOString(),files,objects,products:safe},null,2));console.log(JSON.stringify({searched:pending.length,files,objects,withEvidence:safe.filter(p=>p.evidenceCount).length,withOriginalReferenceRecord:safe.filter(p=>p.originalReferenceRecords).length}));
for(const p of safe)console.log(JSON.stringify({sku:p.sku??p.productId,name:p.name,evidence:p.evidenceCount,exact:p.exactIdentityRecords,original:p.originalReferenceRecords}));
