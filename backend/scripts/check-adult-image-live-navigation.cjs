// Existing production site, anonymous HTTP and Chrome navigation only.
// Never signs in, simulates customer evidence or submits a real purchase.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'artifacts/home-adult-shortcut'),origin='https://kabijoux.com.br';
async function main(){
 const nonGenerative=process.argv.includes('--nongenerative');
 const prefixIndex=process.argv.indexOf('--report-prefix'),reportPrefix=prefixIndex<0?(nonGenerative?'adult-nongenerative':'adult-image'):process.argv[prefixIndex+1];
 assert(/^[a-z0-9-]+$/.test(reportPrefix),'Unsafe report prefix');
 const results=[];async function request(route,status,verify=()=>{}){const r=await fetch(origin+route,{redirect:'manual',signal:AbortSignal.timeout(25000)}),body=await r.text();assert.equal(r.status,status,route);verify(r,body);results.push({route,status:r.status,passed:true});}
 await request('/api/age-verification/status',200,(_,b)=>{const d=JSON.parse(b).data;assert.equal(d.authenticated,false);assert.equal(d.allowed,false);assert.equal(d.available,true)});
 await request('/categoria/sex-shop',307,r=>assert.equal(new URL(r.headers.get('location'),origin).pathname,'/maioridade'));
 await request('/api/products?line=adult&pageSize=1',403);
 await request('/api/cart',401);
 await request('/api/app-store/readiness',200,(_,b)=>{const d=JSON.parse(b);assert.equal(d.adultEnabled,false);assert.equal(d.checks.adultClosed,true)});
 const receipt=JSON.parse(fs.readFileSync(path.join(out,nonGenerative?'adult-nongenerative-private-staging-receipt.json':'adult-image-private-staging-receipt.json'))),first=receipt.products[0];assert(first?.galleryApplied);
 await request(first.url,403,r=>assert(/no-store/.test(r.headers.get('cache-control')??'')));
 const protectedObject=`https://sxohqngzypmxtmuulfoa.supabase.co/storage/v1/object/public/adult-products-private/${first.objectPath}`;
 const publicProbe=await fetch(protectedObject,{method:'HEAD',redirect:'manual',signal:AbortSignal.timeout(20000)});assert(!publicProbe.ok);results.push({name:'new private image rejects public URL',status:publicProbe.status,passed:true});
 const chrome=spawn(path.join(process.env.PROGRAMFILES,'Google/Chrome/Application/chrome.exe'),['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking','--remote-debugging-port=0',`--user-data-dir=${path.join(out,'browser-profile')}`,'about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe']});let socket;
 try{
 const endpoint=await new Promise((resolve,reject)=>{let output='';const timer=setTimeout(()=>reject(Error('Browser startup timeout')),20000);chrome.once('error',reject);chrome.stderr.on('data',b=>{output+=b;const m=output.match(/DevTools listening on (ws:\/\/[^\s]+)/);if(m){clearTimeout(timer);resolve(m[1])}})});
 socket=new WebSocket(endpoint);await new Promise((r,j)=>{socket.addEventListener('open',r,{once:true});socket.addEventListener('error',j,{once:true})});let sequence=0;const jobs=new Map();socket.addEventListener('message',e=>{const row=JSON.parse(e.data),job=jobs.get(row.id);if(job){jobs.delete(row.id);clearTimeout(job.timer);row.error?job.reject(Error(row.error.message)):job.resolve(row.result)}});
 const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const id=++sequence,timer=setTimeout(()=>{jobs.delete(id);reject(Error(method+' timeout'))},25000);jobs.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params,sessionId}))});
 const {browserContextId}=await send('Target.createBrowserContext'),{targetId}=await send('Target.createTarget',{url:'about:blank',browserContextId}),{sessionId}=await send('Target.attachToTarget',{targetId,flatten:true}),command=(m,p)=>send(m,p,sessionId),evaluate=async expression=>{const r=await command('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});assert(!r.exceptionDetails,'Browser evaluation failed');return r.result.value};
 await command('Page.enable');const mobile=[];
 for(const width of [320,390,430]){
  await command('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:true});await command('Page.navigate',{url:origin});let ready=false;
  for(let n=0;n<120;n++){ready=await evaluate("Boolean(document.querySelector('nav[aria-label=\"Categorias rápidas\"] a[href=\"/categoria/sex-shop\"]')) && document.readyState==='complete'");if(ready)break;await new Promise(r=>setTimeout(r,200))}assert(ready,'Production shortcut not rendered');
  const before=await evaluate(`(()=>{const nav=document.querySelector('nav[aria-label="Categorias rápidas"]'),a=nav.querySelector('a[href="/categoria/sex-shop"]');return {shortcutText:a.innerText,href:a.getAttribute('href'),horizontalOverflow:document.documentElement.scrollWidth>innerWidth,cascade:!!document.querySelector('[data-product-id]'),pix:/Pix|PIX/.test(document.body.innerText),cepOnHome:!!document.querySelector('input[placeholder*="CEP"],input[aria-label*="CEP"]')}})()`);assert(before.shortcutText.includes('+18'));assert.equal(before.horizontalOverflow,false);assert(before.cascade&&before.pix);assert.equal(before.cepOnHome,false);
  await evaluate(`document.querySelector('nav[aria-label="Categorias rápidas"] a[href="/categoria/sex-shop"]').click()`);
  let access=false;for(let n=0;n<100;n++){access=await evaluate("location.pathname==='/maioridade' && Boolean(document.querySelector('a[href=\"/entrar?next=/maioridade\"]'))");if(access)break;await new Promise(r=>setTimeout(r,200))}assert(access,'Shortcut did not return to protected sign-in flow');
  const after=await evaluate(`({path:location.pathname,horizontalOverflow:document.documentElement.scrollWidth>innerWidth,adultTitle:document.querySelector('#adult-access-title')?.innerText,loginReturn:document.querySelector('a[href="/entrar?next=/maioridade"]')?.getAttribute('href')})`);assert.equal(after.horizontalOverflow,false);assert.equal(after.adultTitle,'Sex Shop +18');
  const screenshot=path.join(out,`${reportPrefix}-live-navigation-${width}.png`),shot=await command('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(screenshot,Buffer.from(shot.data,'base64'));mobile.push({width,before,after,screenshot:path.relative(root,screenshot)});
 }
 await send('Target.disposeBrowserContext',{browserContextId});
 fs.writeFileSync(path.join(out,`${reportPrefix}-live-navigation.json`),JSON.stringify({at:new Date().toISOString(),origin,passed:true,http:results,mobile,liveCustomerImpersonated:false,livePurchaseExecuted:false},null,2));console.log(JSON.stringify({passed:true,httpChecks:results.length,mobileViewports:mobile.length,livePurchaseExecuted:false}));
 }finally{socket?.close();chrome.kill()}
}
main().catch(e=>{console.error('Production navigation check failed: '+e.name+'; '+e.message.replace(/https?:\/\/\S+/g,'[origin]'));process.exitCode=2});
