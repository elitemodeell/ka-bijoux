// Same workstation/DB, interleaved uncached handlers from build58 and current.
// Real query events; auth boundary controlled; no customer/payment writes.
import {afterAll,describe,expect,it,vi} from 'vitest';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import {NextRequest} from 'next/server';
const state=vi.hoisted(()=>({db:null as any,queries:0,statements:0}));
vi.mock('@/lib/prisma',async()=>{
  const {context}=await import('../scripts/adult-commercial-context.cjs'),{PrismaClient}=await import('@prisma/client');
  const c=context();await c.db.$disconnect();const url=new URL(c.env.DATABASE_URL);url.searchParams.set('connection_limit','1');
  state.db=new PrismaClient({datasources:{db:{url:url.href}},log:[{emit:'event',level:'query'}]});state.db.$on('query',e=>{state.statements++;if(/^\s*(SELECT|WITH)\b/i.test(e.query))state.queries++;});return{prisma:state.db};
});
vi.mock('@/lib/auth',()=>({getCustomerFromRequest:async()=>({id:'controlled-performance'})}));
vi.mock('@/lib/adult-access',async original=>({...await original<any>(),adultCustomer:async()=>({id:'controlled-performance'}),hasAdultEvidence:async()=>true}));
afterAll(async()=>{await state.db?.$disconnect();});
describe.skipIf(process.env.KA_OFFICIAL_READONLY_PROBE!=='1')('uncached real catalogue before/after',()=>{
 it('returns the same two commercial cards with fewer SQL round trips',async()=>{
  const oldSource=execFileSync('git',['show','6c24f0a:backend/app/api/mobile/products/route.ts'],{encoding:'utf8',maxBuffer:300000});
  const names=[...oldSource.matchAll(/from ["']([^"']+)["']/g)].map(m=>m[1]),modules:Record<string,unknown>={};
  for(const name of names)modules[name]=await import(name.startsWith('@/')?'../'+name.slice(2):name);
  const mod={exports:{} as any};new Function('require','module','exports',ts.transpileModule(oldSource,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)((name:string)=>modules[name],mod,mod.exports);
  const {GET:current}=await import('../app/api/mobile/products/route'),{appStoreHandler}=await import('@/lib/distribution-context');
  const handlers={build58:appStoreHandler(mod.exports.GET),build59:appStoreHandler(current)};
  const samples:any[]=[];let expected:string[]=[];
  for(let run=0;run<3;run++)for(const [build,handler]of Object.entries(handlers)){
    state.queries=0;state.statements=0;const start=performance.now();const response=await handler(new NextRequest('https://kabijoux.com.br/api/app-store/products?reviewedAdult=true&pageSize=12&page=1',{headers:{authorization:'Bearer controlled-local-performance','x-ka-reviewed-catalog':'reviewed-v1'}}));
    const body=await response.json(),ms=Math.round(performance.now()-start);expect(response.status).toBe(200);expect(body.data.total).toBe(2);
    const ids=body.data.products.map((p:any)=>p.id).sort();if(!expected.length)expected=ids;expect(ids).toEqual(expected);
    samples.push({build,run,ms,sqlQueries:state.queries,protocolStatements:state.statements,products:ids.length,bytes:Buffer.byteLength(JSON.stringify(body))});
  }
  console.log(JSON.stringify({samples}));
  expect(samples.filter(s=>s.build==='build59').every(s=>s.sqlQueries===1)).toBe(true);
  expect(samples.filter(s=>s.build==='build58').every(s=>s.sqlQueries>1)).toBe(true);
  fs.writeFileSync(path.resolve('../artifacts/home-adult-shortcut/build59-before-after-handlers.json'),JSON.stringify({at:new Date().toISOString(),sourceBefore:'6c24f0a',comparison:'Uncached handlers, same Windows network and official DB, interleaved; not native iPhone latency',authorizationBoundary:'CONTROLLED_LOCAL_FIXTURE',physicalIPhoneTested:false,writes:false,samples},null,2));
 },90000);
});
