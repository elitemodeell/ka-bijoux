const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const file=path.resolve(__dirname,'../../artifacts/home-adult-shortcut/adult-image-generation-blocks.json'),[reason,...skus]=process.argv.slice(2);
assert(['IMAGE_TOOL_SAFETY_REJECTION','IMAGE_TOOL_TECHNICAL_FAILURE','IMAGE_CONTENT_RESTRICTION'].includes(reason));assert(skus.every(s=>/^\d{13}$/.test(s)));
const report=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{products:[]};
for(const sku of skus)if(!report.products.some(p=>p.sku===sku))report.products.push({sku,reason,at:new Date().toISOString()});
report.at=new Date().toISOString();fs.writeFileSync(file,JSON.stringify(report,null,2));console.log(JSON.stringify({recorded:report.products.length}));
