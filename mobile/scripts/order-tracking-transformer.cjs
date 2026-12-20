const path=require('node:path'),fs=require('node:fs'),cp=require('node:child_process'),crypto=require('node:crypto');const root=path.resolve(__dirname,'../..');
const delegate=require('@expo/metro-config/babel-transformer');const target=process.env.KA_ORDER_TRACKING_PLATFORM;const {commit}=require('../../backend/data/real-order-tracking-source-20261203.json')[target];const cache=new Map();
exports.transform=function(args){const relative=path.relative(root,args.filename).split(path.sep).join('/');if(/^(mobile|shared)\//.test(relative)&&!relative.includes('/node_modules/')&&fs.existsSync(args.filename)&&fs.statSync(args.filename).isFile()){
 if(!cache.has(relative)){const src=cp.execFileSync('git',['show',commit+':'+relative],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024});cache.set(relative,src);fs.appendFileSync(path.join(root,'tmp/order-tracking-'+target+'-export-sources.jsonl'),JSON.stringify({file:relative,commit,sha256:crypto.createHash('sha256').update(src).digest('hex')})+'\n');}args={...args,src:cache.get(relative)};}
 return delegate.transform(args);};
if(delegate.getCacheKey)exports.getCacheKey=()=>delegate.getCacheKey()+commit;
