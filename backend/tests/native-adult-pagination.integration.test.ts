import {afterAll,describe,expect,it,vi} from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
const state=vi.hoisted(()=>({db:null as any,authorized:true}));
vi.mock('@/lib/prisma',async()=>{const {context}=await import('../scripts/adult-commercial-context.cjs');state.db=context().db;return {prisma:state.db};});
vi.mock('@/lib/distribution-context',()=>({hasReviewedAppStoreAccess:()=>state.authorized}));
afterAll(async()=>{await state.db?.$disconnect();});
describe.skipIf(process.env.KA_OFFICIAL_READONLY_PROBE!=='1')('official database pagination and execution plans',()=>{
  it('paginates before hydration with exact count/facets; inspects actual EXPLAIN and existing indexes',async()=>{
    const {readNativeAdultPage,nativeAdultPageQuery}=await import('@/lib/native-adult-page');
    const timings=[];let ids:string[]=[];
    for(let page=1;page<=3;page++){
      const started=performance.now(),data=await readNativeAdultPage(new URLSearchParams({page:String(page),pageSize:'1'}));
      timings.push(Math.round(performance.now()-started));expect(data.total).toBe(2);expect(data.ids.length).toBe(page<3?1:0);ids.push(...data.ids);
      expect(data.categories.map(c=>c.count)).toEqual([2]);
    }
    expect(new Set(ids).size).toBe(2);
    expect((await readNativeAdultPage(new URLSearchParams({q:'not-an-official-sku'}))).ids).toEqual([]);
    expect((await readNativeAdultPage(new URLSearchParams({q:'desodorante intimo'}))).total).toBe(2);
    expect((await readNativeAdultPage(new URLSearchParams({q:'Doce Paixao'}))).total).toBe(1);
    const q=nativeAdultPageQuery(new URLSearchParams({pageSize:'12'}));
    const plan=await state.db.$queryRawUnsafe('EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) '+q.text,...q.values);
    const indexes=await state.db.$queryRaw`SELECT tablename,indexname,indexdef FROM pg_indexes WHERE schemaname='public' AND tablename IN ('products','product_images','product_variations','adult_media','categories')`;
    const report={at:new Date().toISOString(),officialDatabase:'sxohqngzypmxtmuulfoa',readonly:true,authorizationBoundary:'CONTROLLED_LOCAL_FIXTURE',physicalIPhoneTested:false,pageSize:1,total:2,distinctIds:ids,returnedCounts:[1,1,0],timings,queryParameters:q.values.length,plan,indexes};
    fs.writeFileSync(path.resolve('../artifacts/home-adult-shortcut/build59-pagination-plan.json'),JSON.stringify(report,null,2));
    state.authorized=false;await expect(readNativeAdultPage(new URLSearchParams())).rejects.toThrow('authorization');
  },60000);
});
