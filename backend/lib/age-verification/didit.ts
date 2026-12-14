import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export const DIDIT_POLICY_VERSION = "2026-12-didit-document-v1";
export const DIDIT_APPLICATION_ID = "ce89e5bd-d8a8-4689-a14f-6270c24abfbf";
export const DIDIT_API_ORIGIN = "https://verification.didit.me";
export const DIDIT_VERIFY_ORIGIN = "https://verify.didit.me";
const uuid = z.string().uuid();
export class DiditUnavailable extends Error { constructor() { super("DIDIT_UNAVAILABLE"); } }

export function diditConfigured() { return Boolean(process.env.DIDIT_API_KEY || process.env.DIDIT_APPLICATION_ID); }
export function diditConfig() {
  const key = process.env.DIDIT_API_KEY, secret = process.env.DIDIT_WEBHOOK_SECRET;
  const application = process.env.DIDIT_APPLICATION_ID, workflow = process.env.DIDIT_WORKFLOW_ID;
  const origin = process.env.AGE_PUBLIC_ORIGIN;
  if (!key || !secret || secret.length < 32 || application !== DIDIT_APPLICATION_ID || !uuid.safeParse(workflow).success || origin !== "https://kabijoux.com.br") throw new DiditUnavailable();
  return { key, secret, application, workflow: workflow!, origin, id: "didit" };
}
export function diditReady() { try { diditConfig(); return true; } catch { return false; } }

async function jsonResponse(response: Response) {
  if (!response.ok || !response.body || !/application\/json/i.test(response.headers.get("content-type") ?? "")) { await response.body?.cancel(); throw new DiditUnavailable(); }
  const reader = response.body.getReader(), chunks: Uint8Array[] = []; let bytes = 0;
  try {
    while (true) { const item = await reader.read(); if (item.done) break; bytes += item.value.byteLength; if (bytes > 1_048_576) throw new DiditUnavailable(); chunks.push(item.value); }
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } catch { throw new DiditUnavailable(); }
  finally { await reader.cancel().catch(() => undefined); }
}
async function request(route: string, body?: unknown) {
  const config = diditConfig();
  try {
    const response = await fetch(`${DIDIT_API_ORIGIN}${route}`, {
      method: body ? "POST" : "GET", headers: { "x-api-key": config.key, Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) console.warn("AGE_DIDIT_API_FAILED", { operation: route.includes("decision") ? "decision" : "start", httpStatus: response.status });
    return await jsonResponse(response);
  } catch { console.warn("AGE_DIDIT_UNAVAILABLE", { operation: route.includes("decision") ? "decision" : "start" }); throw new DiditUnavailable(); }
}

export function diditVendorData(attemptId: string, nonce: string) {
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(attemptId) || !/^[A-Za-z0-9_-]{43}$/.test(nonce)) throw new DiditUnavailable();
  return `ka18:${attemptId}:${nonce}`;
}
export function parseDiditVendorData(value: string) {
  const parts = /^ka18:([A-Za-z0-9_-]{1,100}):([A-Za-z0-9_-]{43})$/.exec(value);
  if (!parts) throw Error("DIDIT_BINDING_INVALID");
  return { attemptId: parts[1], nonce: parts[2] };
}
export function diditVerificationUrl(value: unknown, sessionId: string) {
  uuid.parse(sessionId);
  if (typeof value !== "string") throw new DiditUnavailable();
  const url = new URL(value);
  if (url.origin !== DIDIT_VERIFY_ORIGIN || url.username || url.password || url.hash || url.search || !/^\/(?:pt(?:-BR)?\/)?session\/(?:[A-Za-z0-9_-]{12}|[0-9a-f-]{36})\/?$/.test(url.pathname)) throw new DiditUnavailable();
  return url.href;
}
export async function createDiditSession(attemptId: string, nonce: string, client: "web" | "ios") {
  const config = diditConfig();
  const raw = await request("/v3/session/", { workflow_id: config.workflow, vendor_data: diditVendorData(attemptId, nonce),
    metadata: { purpose: "ka-age-18", policy_version: DIDIT_POLICY_VERSION }, language: "pt-BR",
    callback: client === "ios" ? `${config.origin}/api/age-verification/return` : `${config.origin}/maioridade`,
    callback_method: "initiator",
  });
  const data = z.object({ session_id: uuid, url: z.string().url(), workflow_id: z.literal(config.workflow), vendor_data: z.literal(diditVendorData(attemptId, nonce)) }).parse(raw);
  return { sessionId: data.session_id, verificationUrl: diditVerificationUrl(data.url, data.session_id) };
}

const statuses = ["Not Started", "In Progress", "In Review", "Approved", "Declined", "Abandoned", "Expired", "Kyc Expired", "Resubmitted", "Deleted", "Awaiting User"] as const;
const checkSchema = z.object({ status: z.string(), verification_method: z.string().optional(), age: z.number().int().min(0).max(130).optional().nullable(), date_of_birth: z.string().optional().nullable(), issuing_state: z.string().optional().nullable() }).passthrough();
const decisionSchema = z.object({ session_id: uuid, session_kind: z.literal("user"), environment: z.literal("live"), workflow_id: uuid, vendor_data: z.string().max(180),
  sandbox_scenario: z.null().optional(), status_override: z.object({}).passthrough().optional().nullable(),
  biometric_consent: z.object({ required: z.boolean(), status: z.enum(["not_required", "pending", "given", "declined"]) }).optional().nullable(),
  status: z.enum(statuses), metadata: z.object({ purpose: z.literal("ka-age-18"), policy_version: z.literal(DIDIT_POLICY_VERSION) }).passthrough(),
  id_verifications: z.array(checkSchema).optional().nullable(), liveness_checks: z.array(z.object({ status: z.string() }).passthrough()).optional().nullable(),
  face_matches: z.array(z.object({ status: z.string() }).passthrough()).optional().nullable(), session_url: z.string().url(),
}).passthrough();
export type DiditState = "PENDING" | "VERIFIED" | "UNDERAGE" | "INCONCLUSIVE" | "EXPIRED" | "REVOKED";
export type DiditDecision = { sessionId: string; attemptId: string; nonce: string; state: DiditState; verificationUrl: string };

function documentAge(check: z.infer<typeof checkSchema>, now: Date): number | null {
  if (check.issuing_state !== "BRA" || !check.date_of_birth || !/^\d{4}-\d{2}-\d{2}$/.test(check.date_of_birth)) return null;
  const birth = new Date(`${check.date_of_birth}T00:00:00Z`);
  if (!Number.isFinite(birth.getTime()) || birth.toISOString().slice(0,10) !== check.date_of_birth || birth > now) return null;
  let years = now.getUTCFullYear() - birth.getUTCFullYear();
  if (now.getUTCMonth() < birth.getUTCMonth() || (now.getUTCMonth() === birth.getUTCMonth() && now.getUTCDate() < birth.getUTCDate())) years--;
  if (years < 0 || years > 130 || (check.age != null && check.age !== years)) return null;
  return years;
}
export function interpretDiditDecision(raw: unknown, sessionId: string, now = new Date()): DiditDecision {
  const config = diditConfig(), data = decisionSchema.parse(raw);
  if (data.session_id !== sessionId || data.workflow_id !== config.workflow) throw Error("DIDIT_CONTEXT_INVALID");
  const binding = parseDiditVendorData(data.vendor_data);
  let state: DiditState = "PENDING";
  const documents = data.id_verifications ?? [], ages = documents.map(document => documentAge(document, now));
  if (["Expired", "Kyc Expired"].includes(data.status)) state = "EXPIRED";
  else if (data.status === "Deleted") state = "REVOKED";
  else if (["Approved", "Declined", "Abandoned"].includes(data.status)) {
    const approvedDocuments = documents.length > 0 && documents.every((document, i) => document.status === "Approved" && document.verification_method === "document" && ages[i] !== null && ages[i]! >= 18);
    const liveness = Boolean(data.liveness_checks?.length && data.liveness_checks.every(check => check.status === "Approved"));
    const faceMatch = Boolean(data.face_matches?.length && data.face_matches.every(check => check.status === "Approved"));
    const consent = !data.biometric_consent?.required || data.biometric_consent.status === "given";
    state = data.status === "Approved" && !data.status_override && approvedDocuments && liveness && faceMatch && consent ? "VERIFIED"
      : ages.some(age => age !== null && age < 18) ? "UNDERAGE" : "INCONCLUSIVE";
  }
  // The hosted capability URL is returned only to the authenticated attempt owner.
  return { sessionId, ...binding, state, verificationUrl: diditVerificationUrl(data.session_url, sessionId) };
}
export async function retrieveDiditDecision(sessionId: string) { uuid.parse(sessionId); return interpretDiditDecision(await request(`/v3/session/${sessionId}/decision/`), sessionId); }

export type DiditEvent = { eventId: string; sessionId: string; attemptId: string; nonce: string; occurredAt: Date };
export function validateDiditWebhook(raw: Buffer, headers: Headers, now = Date.now()): DiditEvent {
  const config = diditConfig(), timestamp = headers.get("x-timestamp");
  if (!timestamp || !/^\d{10}$/.test(timestamp) || Math.abs(now - Number(timestamp) * 1000) > 300_000) throw Error("DIDIT_SIGNATURE_INVALID");
  // Next route handlers preserve the exact raw bytes. Authenticate the full body;
  // the deprecated envelope-only signature is deliberately never accepted.
  const expected = createHmac("sha256", config.secret).update(raw).digest();
  const valid = [headers.get("x-signature"), headers.get("x-signature-previous")].some(signature => signature && /^[a-f0-9]{64}$/i.test(signature) && timingSafeEqual(expected, Buffer.from(signature, "hex")));
  if (!valid) throw Error("DIDIT_SIGNATURE_INVALID");
  const event = z.object({ event_id: uuid, session_id: uuid, application_id: z.literal(DIDIT_APPLICATION_ID), environment: z.literal("live"), workflow_id: uuid,
    webhook_type: z.enum(["status.updated", "data.updated"]), vendor_data: z.string().max(180), timestamp: z.number().int(), created_at: z.number().int().nonnegative(),
    sandbox_scenario: z.null().optional(),
  }).passthrough().parse(JSON.parse(raw.toString("utf8")));
  if (event.timestamp !== Number(timestamp) || event.created_at * 1000 > now + 60_000 || event.workflow_id !== config.workflow) throw Error("DIDIT_CONTEXT_INVALID");
  return { eventId: event.event_id, sessionId: event.session_id, ...parseDiditVendorData(event.vendor_data), occurredAt: new Date(event.created_at * 1000) };
}
