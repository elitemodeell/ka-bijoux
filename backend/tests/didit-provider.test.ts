import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DIDIT_APPLICATION_ID, DIDIT_POLICY_VERSION, diditReady, diditVendorData, interpretDiditDecision, validateDiditWebhook, createDiditSession } from "../lib/age-verification/didit";
import { trustedDiditUrl } from "../../mobile/lib/didit-verification";
const session = "11111111-2222-4333-8444-555555555555", workflow = "a52f5d13-7505-4263-acf8-159b3a98810f", nonce = "n".repeat(43);
const now = new Date("2026-12-14T12:00:00Z");
function decision(patch: Record<string, unknown> = {}) { return { session_id: session, session_kind: "user", environment: "live", workflow_id: workflow,
  vendor_data: diditVendorData("attempt", nonce), metadata: { purpose: "ka-age-18", policy_version: DIDIT_POLICY_VERSION }, status: "Approved",
  session_url: "https://verify.didit.me/pt-BR/session/3FaJ9wLqX2Mz", id_verifications: [{ status: "Approved", verification_method: "document", date_of_birth: "2000-12-14", age: 26, issuing_state: "BRA" }], liveness_checks: [{ status: "Approved" }], face_matches: [{ status: "Approved" }], ...patch }; }
beforeEach(() => { for (const [k,v] of Object.entries({ DIDIT_API_KEY: "synthetic-test-only", DIDIT_WEBHOOK_SECRET: "s".repeat(43), DIDIT_APPLICATION_ID, DIDIT_WORKFLOW_ID: workflow, AGE_PUBLIC_ORIGIN: "https://kabijoux.com.br" })) vi.stubEnv(k,v); });
describe("Didit documentary assurance", () => {
  it("recognizes documentary +18 only after all three checks", () => expect(interpretDiditDecision(decision(), session, now).state).toBe("VERIFIED"));
  it.each(["id_verifications", "liveness_checks", "face_matches"])("a status-only/manual approval without %s is not proof", field => expect(interpretDiditDecision(decision({ [field]: [] }), session, now).state).toBe("INCONCLUSIVE"));
  it.each(["liveness_checks", "face_matches"])("declined %s cannot authorize", field => expect(interpretDiditDecision(decision({ [field]: [{ status: "Declined" }] }), session, now).state).toBe("INCONCLUSIVE"));
  it.each(["2008-12-15", "2009-01-01"])("detects a person below 18 (%s)", dob => expect(interpretDiditDecision(decision({ id_verifications: [{ status: "Approved", date_of_birth: dob, issuing_state: "BRA" }] }), session, now).state).toBe("UNDERAGE"));
  it("handles the exact eighteenth birthday", () => expect(interpretDiditDecision(decision({ id_verifications: [{ status: "Approved", verification_method: "document", date_of_birth: "2008-12-14", issuing_state: "BRA" }] }), session, now).state).toBe("VERIFIED"));
  it.each(["id_lookup", "wallet", undefined])("does not substitute %s for the configured documentary method", method => expect(interpretDiditDecision(decision({ id_verifications: [{ status: "Approved", verification_method: method, date_of_birth: "2000-12-14", issuing_state: "BRA" }] }), session, now).state).toBe("INCONCLUSIVE"));
  it.each(["pending", "declined"])("cannot approve a required biometric consent that is %s", status => expect(interpretDiditDecision(decision({ biometric_consent: { required: true, status } }), session, now).state).toBe("INCONCLUSIVE"));
  it.each(["2027-01-01", "2000-02-30", "invalid"])("rejects invalid document date %s", dob => expect(interpretDiditDecision(decision({ id_verifications: [{ status: "Approved", date_of_birth: dob, issuing_state: "BRA" }] }), session, now).state).toBe("INCONCLUSIVE"));
  it.each([{ environment: "sandbox" }, { workflow_id: session }, { session_id: workflow }, { sandbox_scenario: "approve" }, { vendor_data: "another-owner" }])("rejects an incompatible context %j", patch => expect(() => interpretDiditDecision(decision(patch), session, now)).toThrow());
  it.each(["Approved", "Declined"])("a manual %s override cannot grant or preserve proof", status => expect(interpretDiditDecision(decision({ status, status_override: { automatic_status: "Approved" } }), session, now).state).toBe("INCONCLUSIVE"));
  it.each([["Not Started","PENDING"],["In Review","PENDING"],["Expired","EXPIRED"],["Abandoned","INCONCLUSIVE"],["Deleted","REVOKED"]])("maps %s safely", (status,state) => expect(interpretDiditDecision(decision({ status }), session, now).state).toBe(state));
  it("returns no identity, photos or biometric payload", () => expect(Object.keys(interpretDiditDecision(decision(), session, now)).sort()).toEqual(["attemptId", "nonce", "sessionId", "state", "verificationUrl"]));
  it("never uses another application's credentials", () => { vi.stubEnv("DIDIT_APPLICATION_ID",session); expect(diditReady()).toBe(false); });
  it("calls the official session endpoint without identity prefill", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ session_id: session, url: decision().session_url, vendor_data: diditVendorData("attempt",nonce), workflow_id: workflow }), { headers: { "Content-Type": "application/json" } })); vi.stubGlobal("fetch",fetcher);
    await createDiditSession("attempt",nonce,"ios"); const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("https://verification.didit.me/v3/session/"); expect(init.redirect).toBe("error");
    const body = JSON.parse(init.body); expect(body.callback).toBe("https://kabijoux.com.br/api/age-verification/return"); expect(body).not.toHaveProperty("expected_details"); expect(body).not.toHaveProperty("contact_details");
  });
});
describe("Didit signed webhooks", () => {
  function envelope(patch = {}) { const timestamp = Math.floor(now.getTime()/1000); const raw = Buffer.from(JSON.stringify({ event_id: session, session_id: session, application_id: DIDIT_APPLICATION_ID, environment: "live", workflow_id: workflow, webhook_type: "status.updated", vendor_data: diditVendorData("attempt",nonce), timestamp, created_at: timestamp, ...patch })); return { raw, headers: new Headers({ "x-timestamp": String(timestamp), "x-signature": createHmac("sha256","s".repeat(43)).update(raw).digest("hex") }) }; }
  it("authenticates exact raw bytes and binds session/application/workflow", () => { const {raw,headers}=envelope(); expect(validateDiditWebhook(raw,headers,now.getTime())).toMatchObject({ sessionId: session, attemptId: "attempt", nonce }); });
  it("rejects body tampering and envelope-only signatures", () => { const {raw,headers}=envelope(); expect(()=>validateDiditWebhook(Buffer.concat([raw,Buffer.from(" ")]),headers,now.getTime())).toThrow(); headers.set("x-signature-simple",headers.get("x-signature")!);headers.delete("x-signature");expect(()=>validateDiditWebhook(raw,headers,now.getTime())).toThrow(); });
  it("rejects stale delivery timestamps", () => {const {raw,headers}=envelope();expect(()=>validateDiditWebhook(raw,headers,now.getTime()+301000)).toThrow();});
  it.each([{ environment:"sandbox" },{ application_id:session },{ workflow_id:session },{ timestamp:1 },{ webhook_type:"user.status.updated" }])("rejects signed incompatible payload %j", patch => {const {raw,headers}=envelope(patch);expect(()=>validateDiditWebhook(raw,headers,now.getTime())).toThrow();});
});
describe("native verifier URL boundary", () => {
  it("accepts the official localized hosted verifier",()=>expect(trustedDiditUrl(decision().session_url)).toBe(decision().session_url));
  it.each(["https://evil.test/session/3FaJ9wLqX2Mz","https://verify.didit.me.evil.test/session/3FaJ9wLqX2Mz","http://verify.didit.me/session/3FaJ9wLqX2Mz","https://verify.didit.me/catalog","https://verify.didit.me/session/3FaJ9wLqX2Mz?redirect=store","https://user@verify.didit.me/session/3FaJ9wLqX2Mz"])("rejects %s",url=>expect(()=>trustedDiditUrl(url)).toThrow());
});
