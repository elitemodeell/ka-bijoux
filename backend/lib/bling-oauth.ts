import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { prisma } from "./prisma";
import { z } from "zod";

// The existing KA application, not the connector's OAuth identity or another
// project's account. No browser token or credential is accepted from clients.
export const KA_BLING_CLIENT_FINGERPRINT = "2a042773b7cdbcc94f62ec6bd150f63655fad6e381890bb60ea5c10c16b8eb74";
const project = "sxohqngzypmxtmuulfoa", credentialKey = "ka-bijoux-existing-bling";
export type BlingOAuthEnvironment = { BLING_CLIENT_ID?: string; BLING_CLIENT_SECRET?: string; BLING_TOKEN_ENCRYPTION_KEY?: string; DATABASE_URL?: string };
export const currentBlingEnvironment = (): BlingOAuthEnvironment => ({ BLING_CLIENT_ID: process.env.BLING_CLIENT_ID, BLING_CLIENT_SECRET: process.env.BLING_CLIENT_SECRET, BLING_TOKEN_ENCRYPTION_KEY: process.env.BLING_TOKEN_ENCRYPTION_KEY, DATABASE_URL: process.env.DATABASE_URL });
const tokens = z.object({ access_token: z.string().min(10).max(20000), refresh_token: z.string().min(10).max(20000), expires_at: z.number().finite().positive(), scope: z.string().max(10000).optional(), token_type: z.literal("Bearer").optional() });
export type BlingTokens = z.infer<typeof tokens>;
export type BlingEnvelope = { ciphertext: string; iv: string; tag: string };
export class BlingOAuthUnavailable extends Error { constructor() { super("A conexão Bling autorizada precisa de atenção. A venda permanece protegida."); } }
function configuration(env: BlingOAuthEnvironment) {
  try {
    if (!env.BLING_CLIENT_ID || !env.BLING_CLIENT_SECRET || !/^[a-f0-9]{64}$/i.test(env.BLING_TOKEN_ENCRYPTION_KEY ?? "") || createHash("sha256").update(env.BLING_CLIENT_ID).digest("hex") !== KA_BLING_CLIENT_FINGERPRINT) throw Error();
    const database = new URL(env.DATABASE_URL ?? "");
    if (!(database.hostname === `db.${project}.supabase.co` || database.hostname.endsWith(".pooler.supabase.com") && decodeURIComponent(database.username) === `postgres.${project}`)) throw Error();
    return { clientId: env.BLING_CLIENT_ID, secret: env.BLING_CLIENT_SECRET, key: Buffer.from(env.BLING_TOKEN_ENCRYPTION_KEY!, "hex"), aad: Buffer.from(`KA Bijoux|${project}|${KA_BLING_CLIENT_FINGERPRINT}`) };
  } catch { throw new BlingOAuthUnavailable(); }
}
export function blingOAuthConfigured(env = currentBlingEnvironment()) { try { configuration(env); return true; } catch { return false; } }
export function sealBlingTokens(value: BlingTokens, env: BlingOAuthEnvironment): BlingEnvelope {
  const config = configuration(env), iv = randomBytes(12), cipher = createCipheriv("aes-256-gcm", config.key, iv); cipher.setAAD(config.aad);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(tokens.parse(value)), "utf8"), cipher.final()]);
  return { ciphertext: encrypted.toString("base64"), iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64") };
}
export function openBlingTokens(envelope: BlingEnvelope, env: BlingOAuthEnvironment): BlingTokens {
  try { const config = configuration(env), decipher = createDecipheriv("aes-256-gcm", config.key, Buffer.from(envelope.iv, "base64")); decipher.setAAD(config.aad); decipher.setAuthTag(Buffer.from(envelope.tag, "base64")); return tokens.parse(JSON.parse(Buffer.concat([decipher.update(Buffer.from(envelope.ciphertext, "base64")), decipher.final()]).toString("utf8"))); }
  catch { throw new BlingOAuthUnavailable(); }
}
export async function getBlingAccessToken(env = currentBlingEnvironment(), request = fetch): Promise<string> {
  const config = configuration(env);
  try {
    return await prisma.$transaction(async tx => {
      // Serialize refresh across serverless instances, not only this process.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(193014, 2218)`;
      const rows = await tx.$queryRaw<Array<BlingEnvelope & { client_fingerprint: string; revision: number }>>`SELECT ciphertext, iv, tag, client_fingerprint, revision FROM ka_catalog_private.bling_oauth_credentials WHERE credential_key=${credentialKey} FOR UPDATE`;
      if (rows.length !== 1 || rows[0].client_fingerprint !== KA_BLING_CLIENT_FINGERPRINT) throw new BlingOAuthUnavailable();
      const current = openBlingTokens(rows[0], env);
      if (current.expires_at - Date.now() > 120000) return current.access_token;
      const response = await request("https://api.bling.com.br/Api/v3/oauth/token", { method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(15000), headers: { Authorization: `Basic ${Buffer.from(`${config.clientId}:${config.secret}`).toString("base64")}`, Accept: "1.0", "Content-Type": "application/x-www-form-urlencoded", "enable-jwt": "1" }, body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: current.refresh_token }) });
      if (!response.ok) throw new BlingOAuthUnavailable();
      const value = z.object({ access_token: z.string(), refresh_token: z.string(), expires_in: z.coerce.number().int().positive().max(86400), scope: z.string().optional() }).parse(await response.json());
      const next = tokens.parse({ access_token: value.access_token, refresh_token: value.refresh_token, expires_at: Date.now() + value.expires_in * 1000, scope: value.scope ?? current.scope, token_type: "Bearer" }), sealed = sealBlingTokens(next, env);
      const changed = await tx.$executeRaw`UPDATE ka_catalog_private.bling_oauth_credentials SET ciphertext=${sealed.ciphertext}, iv=${sealed.iv}, tag=${sealed.tag}, revision=revision+1, updated_at=now() WHERE credential_key=${credentialKey} AND revision=${rows[0].revision}`;
      if (changed !== 1) throw new BlingOAuthUnavailable();
      return next.access_token;
    }, { timeout: 30000, maxWait: 10000 });
  } catch { throw new BlingOAuthUnavailable(); }
}
