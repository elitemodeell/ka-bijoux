import {beforeEach,describe,expect,it,vi} from 'vitest';
const sync=vi.hoisted(()=>vi.fn());
vi.mock('@/lib/adult-commercial-sync',()=>({syncApprovedAdultCommerce:sync}));
import {GET} from '@/app/api/cron/adult-commercial/route';
beforeEach(()=>{vi.stubEnv('CRON_SECRET','controlled-secret');sync.mockResolvedValue({updated:173,failed:0,photosChanged:false,approvalsChanged:false});});
describe('scheduled official commerce authorization',()=>{
 it.each([undefined,'Bearer wrong','controlled-secret'])('denies %s before ERP or catalogue access',async value=>{const r=await GET(new Request('https://kabijoux.com.br/api/cron/adult-commercial',{headers:value?{authorization:value}:{}}));expect(r.status).toBe(401);expect(sync).not.toHaveBeenCalled();});
 it('uses the existing secret and returns only private operational counts',async()=>{const r=await GET(new Request('https://kabijoux.com.br/api/cron/adult-commercial',{headers:{authorization:'Bearer controlled-secret'}}));expect(r.status).toBe(200);expect(r.headers.get('cache-control')).toContain('no-store');expect(await r.text()).not.toContain('controlled-secret');expect(sync).toHaveBeenCalledOnce();});
});
