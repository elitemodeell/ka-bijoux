// Existing KA Bijoux OAuth only; GET catalogue/stock, never update products.
const fs=require('node:fs'),path=require('node:path');
const {blingRead}=require('./lib/bling-oauth-client.cjs');
const out=path.resolve(__dirname,'../../artifacts/home-adult-shortcut');
async function main(){
 const audit=JSON.parse(fs.readFileSync(path.join(out,'adult-storefront-audit.json'),'utf8'));
 if(audit.databaseProject!=='sxohqngzypmxtmuulfoa')throw Error('Official database audit required');
 const codes=[...new Set(audit.products.map(p=>p.sku).filter(Boolean))],rows=[];
 for(let i=0;i<codes.length;i+=80){
  const data=await blingRead('/produtos',new URLSearchParams([['pagina','1'],['limite','100'],['criterio','5'],...codes.slice(i,i+80).map(c=>['codigos[]',c])]));
  if(!Array.isArray(data)||data.length===100||data.some(p=>!codes.slice(i,i+80).includes(p.codigo)))throw Error('Unexpected ERP catalogue identity/pagination');
  rows.push(...data);
 }
 if(!rows.length)throw Error('No official KA SKU could be matched; no other account was queried');
 const stock=new Map();for(let i=0;i<rows.length;i+=80){const ids=rows.slice(i,i+80).map(p=>p.id),data=await blingRead('/estoques/saldos',new URLSearchParams(ids.map(id=>['idsProdutos[]',String(id)])));if(!Array.isArray(data)||data.some(s=>!ids.includes(s.produto?.id)))throw Error('ERP stock identity mismatch');for(const s of data)stock.set(s.produto.id,Number(s.saldoVirtualTotal));}
 const matched=new Map(rows.map(p=>[p.codigo,p]));const products=audit.products.map(p=>{const b=matched.get(p.sku);return{id:p.id,sku:p.sku,found:!!b,erpId:b?.id??null,erpActive:b?.situacao==='A',databasePrice:p.price,erpPrice:b?Number(b.preco):null,priceMatches:b?Math.round(Number(b.preco)*100)===Math.round(p.price*100):false,databaseStock:p.stock,erpStock:b?(stock.get(b.id)??null):null}});
 const report={at:new Date().toISOString(),readOnly:true,source:'existing-KA-backend-OAuth',requestedProducts:codes.length,matchedProducts:rows.length,positivePriceAndStock:products.filter(p=>p.erpActive&&p.erpPrice>0&&p.erpStock>0).length,priceDifferences:products.filter(p=>p.found&&!p.priceMatches).length,noProductUpdates:true,products};
 fs.writeFileSync(path.join(out,'adult-bling-audit.json'),JSON.stringify(report,null,2));const {products:_,...summary}=report;console.log(JSON.stringify(summary));
}
main().catch(e=>{const report={at:new Date().toISOString(),readOnly:true,completed:false,error:String(e.message).replace(/https?:\/\/\S+/g,'[URL suppressed]')};fs.writeFileSync(path.join(out,'adult-bling-audit.json'),JSON.stringify(report,null,2));console.error(JSON.stringify(report));process.exitCode=2});
