import {describe,expect,it} from 'vitest';
import {adultInventoryBalance} from '@/lib/adult-inventory-balance';
describe('ERP changes with local inventory consumption',()=>{
 it('keeps sold local units unavailable while ERP balance is unchanged',()=>expect(adultInventoryBalance(8,10,10)).toBe(8));
 it('makes a genuine replenishment available after a local sell-out without restoring the sold unit',()=>expect(adultInventoryBalance(0,6,1)).toBe(5));
 it('deducts independent physical-store movements instead of merely taking the smaller balance',()=>expect(adultInventoryBalance(8,8,10)).toBe(6));
 it('does not exceed current ERP inventory even after a negative balance is corrected',()=>expect(adultInventoryBalance(0,3,-2)).toBe(3));
 it('fails conservatively when prior proof is missing but local orders exist',()=>expect(adultInventoryBalance(0,6,undefined,true)).toBe(0));
 it('mirrors actual ERP when no local order or prior proof exists',()=>expect(adultInventoryBalance(0,6,undefined,false)).toBe(6));
 it('preserves real negative availability rather than fabricating units',()=>expect(adultInventoryBalance(2,-1,2)).toBe(-1));
 it.each([NaN,Infinity,1.5])('rejects invalid inventory %s',v=>expect(()=>adultInventoryBalance(v,1,1)).toThrow());
});
