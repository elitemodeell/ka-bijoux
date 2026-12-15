const fs=require('node:fs'),path=require('node:path'),{parseEnv}=require('node:util'),{PrismaClient}=require('@prisma/client');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'artifacts/home-adult-shortcut');
function context(){
 const env={...parseEnv(fs.readFileSync(path.join(root,'backend/.env'),'utf8'))},url=new URL(env.DATABASE_URL);
 if(!(url.hostname==='db.sxohqngzypmxtmuulfoa.supabase.co'||url.hostname.endsWith('.pooler.supabase.com')&&decodeURIComponent(url.username)==='postgres.sxohqngzypmxtmuulfoa'))throw Error('Official KA database mismatch');
 if(env.SUPABASE_URL!=='https://sxohqngzypmxtmuulfoa.supabase.co')throw Error('Official KA storage mismatch');
 url.searchParams.set('connection_limit','1');return {root,out,env,db:new PrismaClient({datasources:{db:{url:url.href}},log:[]})};
}
module.exports={context};
