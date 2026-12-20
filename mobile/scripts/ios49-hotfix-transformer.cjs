// Reads immutable Git objects during export; never checks out or replaces local files.
const path=require('node:path'),fs=require('node:fs'),cp=require('node:child_process'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..');
const delegate=require('@expo/metro-config/babel-transformer');
const {commit}=require('../../backend/data/ios49-price-hotfix-source.json');
const cache=new Map();
exports.transform=function(args){
  const relative=path.relative(root,args.filename).split(path.sep).join('/');
  // Metro creates virtual require.context modules for Expo Router; keep their
  // generated route map instead of trying to read them as repository files.
  if(/^(mobile|shared)\//.test(relative)&&!relative.includes('/node_modules/')&&fs.existsSync(args.filename)&&fs.statSync(args.filename).isFile()){
    if(!cache.has(relative)){
      const src=cp.execFileSync('git',['show',commit+':'+relative],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024});
      cache.set(relative,src);
      fs.appendFileSync(path.join(root,'tmp/ios49-export-sources.jsonl'),JSON.stringify({file:relative,commit,sha256:crypto.createHash('sha256').update(src).digest('hex')})+'\n');
    }
    args={...args,src:cache.get(relative)};
  }
  return delegate.transform(args);
};
if(delegate.getCacheKey)exports.getCacheKey=()=>delegate.getCacheKey()+commit;
