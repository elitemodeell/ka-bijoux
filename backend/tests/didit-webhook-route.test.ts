import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const mocks=vi.hoisted(()=>({retrieve:vi.fn(),apply:vi.fn()}));
vi.mock("@/lib/age-verification/didit",async importOriginal=>({...await importOriginal<any>(),retrieveDiditDecision:mocks.retrieve}));
vi.mock("@/lib/age-verification/didit-service",()=>({applyDiditDecision:mocks.apply}));
import { POST } from "../app/api/webhooks/age-verification/route";
import { DIDIT_APPLICATION_ID, diditVendorData } from "../lib/age-verification/didit";
const session="11111111-2222-4333-8444-555555555555",workflow="a52f5d13-7505-4263-acf8-159b3a98810f",nonce="n".repeat(43);
const decision={sessionId:session,attemptId:"attempt",nonce,state:"REVOKED",verificationUrl:"https://verify.didit.me/session/3FaJ9wLqX2Mz"};
function request(patch={},invalidSignature=false){
  const timestamp=Math.floor(Date.now()/1000),raw=JSON.stringify({event_id:session,session_id:session,application_id:DIDIT_APPLICATION_ID,environment:"live",workflow_id:workflow,webhook_type:"status.updated",vendor_data:diditVendorData("attempt",nonce),timestamp,created_at:timestamp-60,...patch});
  return new NextRequest("https://kabijoux.com.br/api/webhooks/age-verification",{method:"POST",headers:{"content-type":"application/json","x-timestamp":String(timestamp),"x-signature":invalidSignature?"0".repeat(64):createHmac("sha256","s".repeat(43)).update(raw).digest("hex")},body:raw});
}
beforeEach(()=>{for(const [k,v]of Object.entries({DIDIT_API_KEY:"synthetic-test-only",DIDIT_WEBHOOK_SECRET:"s".repeat(43),DIDIT_APPLICATION_ID,DIDIT_WORKFLOW_ID:workflow,AGE_PUBLIC_ORIGIN:"https://kabijoux.com.br"}))vi.stubEnv(k,v);mocks.retrieve.mockResolvedValue(decision);mocks.apply.mockResolvedValue({applied:true});vi.spyOn(console,"warn").mockImplementation(()=>{});});
describe("actual Didit webhook HTTP boundary",()=>{
  it("reconciles a signed delivery with the API before writing evidence",async()=>{expect((await POST(request())).status).toBe(200);expect(mocks.retrieve).toHaveBeenCalledWith(session);expect(mocks.apply).toHaveBeenCalledWith(decision);});
  it("does not discard a current revocation because its delivery has an older timestamp",async()=>{await POST(request({created_at:Math.floor(Date.now()/1000)-120}));expect(mocks.apply).toHaveBeenCalledWith(decision);});
  it("rejects invalid raw-body signatures without querying the provider",async()=>{expect((await POST(request({},true))).status).toBe(401);expect(mocks.retrieve).not.toHaveBeenCalled();expect(mocks.apply).not.toHaveBeenCalled();});
  it.each([{environment:"sandbox"},{application_id:session},{workflow_id:session}])("rejects a signed wrong context %j",async patch=>{expect((await POST(request(patch))).status).toBe(401);expect(mocks.apply).not.toHaveBeenCalled();});
  it("rejects a decision bound to another account attempt",async()=>{mocks.retrieve.mockResolvedValue({...decision,nonce:"x".repeat(43)});expect((await POST(request())).status).toBe(503);expect(mocks.apply).not.toHaveBeenCalled();});
  it("keeps provider communication failures closed and requests a retry",async()=>{mocks.retrieve.mockRejectedValue(Error("unavailable"));expect((await POST(request())).status).toBe(503);expect(mocks.apply).not.toHaveBeenCalled();});
  it("does not turn a repeated event into a new approval",async()=>{mocks.apply.mockResolvedValueOnce({applied:true}).mockResolvedValueOnce({applied:false});await POST(request());expect((await (await POST(request())).json()).data).toEqual({applied:false});});
});
