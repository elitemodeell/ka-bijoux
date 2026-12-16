const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {context}=require('./adult-commercial-context.cjs');
async function main(){const {root,out,db}=context();try{
 const name='20261215190000_catalog_revision',bytes=fs.readFileSync(path.join(root,'backend/prisma/migrations',name,'migration.sql')),checksum=crypto.createHash('sha256').update(bytes).digest('hex');
 const previous=await db.$queryRaw`SELECT checksum FROM public._prisma_migrations WHERE migration_name=${name} AND finished_at IS NOT NULL`;
 if(previous.length)assert.equal(previous[0].checksum,checksum);else await db.$transaction(async tx=>{
  for(const statement of bytes.toString().split('-- statement-breakpoint').map(s=>s.trim()).filter(Boolean))await tx.$executeRawUnsafe(statement);
  await tx.$executeRaw`INSERT INTO public._prisma_migrations(id,checksum,finished_at,migration_name,started_at,applied_steps_count) VALUES(${crypto.randomUUID()},${checksum},now(),${name},now(),1)`;
 },{timeout:30000});
 const triggers=await db.$queryRaw`SELECT count(*)::int AS count FROM pg_trigger WHERE tgname='ka_catalog_revision_changed'`;
 assert.equal(triggers[0].count,14);
 const security=await db.$queryRaw`SELECT c.relrowsecurity AND NOT has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE') AND NOT has_table_privilege('authenticated',c.oid,'SELECT,INSERT,UPDATE,DELETE') AS closed FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='ka_catalog_private' AND c.relname='catalog_revision'`;
 assert(security[0].closed);
 let invalidates=false;try{await db.$transaction(async tx=>{const [b]=await tx.$queryRaw`SELECT version FROM ka_catalog_private.catalog_revision WHERE id='storefront'`;await tx.$executeRaw`UPDATE public.store_settings SET id=id WHERE false`;const [a]=await tx.$queryRaw`SELECT version FROM ka_catalog_private.catalog_revision WHERE id='storefront'`;assert.equal(a.version,b.version+1n);invalidates=true;throw Error('READONLY_ROLLBACK');});}catch(e){if(e.message!=='READONLY_ROLLBACK')throw e;}
 const report={at:new Date().toISOString(),project:'sxohqngzypmxtmuulfoa',migration:name,checksum,triggers:14,rlsClosed:true,transactionalInvalidationVerified:invalidates,productDataChanged:false};fs.writeFileSync(path.join(out,'catalog-performance-revision.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await db.$disconnect()}}
main().catch(e=>{console.error(JSON.stringify({error:e.name,code:e.code,message:e.name==='AssertionError'?e.message:'Migration stopped; credentials suppressed'}));process.exitCode=2});
