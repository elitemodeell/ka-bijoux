const config=require('./metro.config.js');const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'),release=require('../backend/data/real-order-tracking-source-20261203.json');
const target=process.env.KA_ORDER_TRACKING_PLATFORM;if(!['ios','android','iosLegacy'].includes(target))throw Error('Explicit platform required');const {commit}=release[target];
const allowed=new Set(cp.execFileSync('git',['ls-tree','-r','--name-only',commit,'--','mobile/app'],{cwd:root,encoding:'utf8'}).trim().split('\n'));
const escape=value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const appDir=path.join(__dirname,'app');const extra=fs.readdirSync(appDir,{recursive:true}).filter(file=>/\.[jt]sx?$/.test(file)).map(file=>'mobile/app/'+file.split(path.sep).join('/')).filter(file=>!allowed.has(file)).map(file=>new RegExp('^'+escape(path.resolve(root,file))+'$'));
config.resolver.blockList=[...(Array.isArray(config.resolver.blockList)?config.resolver.blockList:config.resolver.blockList?[config.resolver.blockList]:[]),...extra];
config.transformer.babelTransformerPath=require.resolve('./scripts/order-tracking-transformer.cjs');config.cacheVersion='order-tracking-'+target+'-'+commit;module.exports=config;
