// Validate the actual release JS/Hermes bundle locally, without a project copy,
// native compilation, credentials, upload or remote service changes.
const path=require('node:path'),{spawnSync}=require('node:child_process');
const mobile=path.resolve(__dirname,'..'),root=path.resolve(mobile,'..');
if(path.resolve(process.cwd()).toLowerCase()!==mobile.toLowerCase())throw Error('Use the original mobile directory.');
const fs=require('node:fs'),space=fs.statfsSync(root);if(space.bavail*space.bsize<5*1024**3)throw Error('Export blocked below 5GiB free.');
const crypto=require('node:crypto');
function sourceHash(){const hash=crypto.createHash('sha256');function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){if(['node_modules','.git'].includes(entry.name))continue;const file=path.join(dir,entry.name);if(entry.isDirectory())walk(file);else if(/\.(ts|tsx|js|cjs|json)$/.test(entry.name)){hash.update(path.relative(root,file));hash.update(fs.readFileSync(file));}}}for(const dir of ['app','components','hooks','lib','services','stores','constants'])walk(path.join(mobile,dir));walk(path.join(root,'shared'));for(const name of ['app.config.js','app.json','eas.json','metro.config.js','package.json'])hash.update(fs.readFileSync(path.join(mobile,name)));return hash.digest('hex');}
const before=sourceHash();
require('./build-ios-without-project-copy.cjs').configureBuildEnvironment(require('./homologation-config.cjs').readEnvFile(path.join(mobile,'.env.local')));
const result=spawnSync(process.execPath,[require.resolve('expo/bin/cli'),'export','--platform','ios','--output-dir',path.join(root,'artifacts/performance-ios-export-51'),'--max-workers','2'],{cwd:mobile,env:{...process.env,CI:'1',EAS_BUILD_PLATFORM:'ios'},windowsHide:true,stdio:'inherit'});
const unchanged=sourceHash()===before;
fs.writeFileSync(path.join(root,'artifacts/performance-ios-export-result.json'),JSON.stringify({at:new Date().toISOString(),version:'1.1.4',build:'51',passed:result.status===0&&!result.error&&unchanged,runtimeSourceSha256:before,runtimeSourcesUnchangedDuringExport:unchanged,remoteBuildStarted:false,physicalIphoneTested:false,output:'artifacts/performance-ios-export-51'},null,2));
if(result.error||!unchanged)console.error('Local release export failed or runtime source changed; rerun before a remote build.');process.exitCode=result.status===0&&!unchanged?2:result.status??2;
