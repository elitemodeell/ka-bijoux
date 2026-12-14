import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { diditConfigured, diditReady } from "./didit";

export const POLICY_VERSION = "2026-12-v1";
export class ProviderUnavailable extends Error {}
export function providerConfig() {
  const { AGE_PROVIDER_URL: address, AGE_PROVIDER_API_KEY: key, AGE_PROVIDER_WEBHOOK_SECRET: secret, AGE_PROVIDER_ID: id, AGE_PUBLIC_ORIGIN: origin } = process.env;
  if (!address || !key || !secret || secret.length < 32 || !id || !origin) throw new ProviderUnavailable("Verificação indisponível.");
  const url = new URL(address);
  if (url.protocol !== "https:" || url.username || url.password || new URL(origin).protocol !== "https:") throw new ProviderUnavailable("Configuração inválida.");
  const redirects = (process.env.AGE_PROVIDER_REDIRECT_ORIGINS ?? "").split(",").map(value => value.trim()).filter(Boolean);
  if (!redirects.length || redirects.some(value => { const target = new URL(value); return target.protocol !== "https:" || target.origin !== value; })) throw new ProviderUnavailable("Destinos do fornecedor não configurados.");
  return { address: url.origin, key, secret, id, origin: new URL(origin).origin };
}
export function providerReady() { if (diditConfigured()) return diditReady(); try { providerConfig(); return true; } catch { return false; } }

// Attribute-only gateway contract. NOT a pretend implementation of any vendor's API.
// A contracted provider/adapter must implement this documented, authenticated contract.
export async function startProviderSession(input: { attemptId: string; nonce: string }) {
  const config = providerConfig();
  const response = await fetch(`${config.address}/v1/age-sessions`, {
    method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(12_000),
    headers: { Authorization: `Bearer ${config.key}`, "Content-Type": "application/json", "Idempotency-Key": input.attemptId },
    body: JSON.stringify({ reference: input.attemptId, nonce: input.nonce, minimumAge: 18,
      requestedAttribute: "over18", policyVersion: POLICY_VERSION,
      callbackUrl: `${config.origin}/api/webhooks/age-verification`, returnUrl: `${config.origin}/maioridade`,
    }),
  });
  if (!response.ok) throw new ProviderUnavailable("Fornecedor indisponível.");
  const session = z.object({ sessionId: z.string().min(1).max(200), verificationUrl: z.string().url() }).parse(await response.json());
  const verificationUrl = new URL(session.verificationUrl);
  const allowed = (process.env.AGE_PROVIDER_REDIRECT_ORIGINS ?? "").split(",").map(v => v.trim());
  if (verificationUrl.protocol !== "https:" || verificationUrl.username || verificationUrl.password || !allowed.includes(verificationUrl.origin)) throw new ProviderUnavailable("Destino do fornecedor inválido.");
  return session;
}

const eventSchema = z.object({
  eventId: z.string().min(1).max(200), reference: z.string().min(1).max(100), sessionId: z.string().min(1).max(200),
  nonce: z.string().min(32).max(200), occurredAt: z.string().datetime(),
  decision: z.enum(["VERIFIED", "UNDERAGE", "INCONCLUSIVE", "REVOKED"]),
  over18: z.boolean().nullable(), assurance: z.enum(["verified_attribute", "high_assurance_estimation"]),
  policyVersion: z.literal(POLICY_VERSION),
}).strict();
export type AgeEvent = z.infer<typeof eventSchema>;

export function validateProviderEvent(raw: string, timestamp: string | null, signature: string | null, now = Date.now()) {
  const { secret } = providerConfig();
  if (!timestamp || !/^\d{10}$/.test(timestamp) || Math.abs(now - Number(timestamp) * 1000) > 300_000 || !signature || !/^[a-f0-9]{64}$/i.test(signature)) throw new Error("Assinatura inválida.");
  const expected = createHmac("sha256", secret).update(`${timestamp}.${raw}`).digest();
  if (!timingSafeEqual(expected, Buffer.from(signature, "hex"))) throw new Error("Assinatura inválida.");
  const event = eventSchema.parse(JSON.parse(raw));
  if ((event.decision === "VERIFIED" && event.over18 !== true) || (event.decision === "UNDERAGE" && event.over18 !== false) || Date.parse(event.occurredAt) > now + 60_000) throw new Error("Decisão inconsistente.");
  return event;
}
