import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import jwt from "jsonwebtoken";
import type { Admin } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { signAdminToken } from "@/lib/auth";
import { effectivePermissions } from "@/lib/admin-permissions";
import { AdminPasswordError } from "@/lib/admin-password";
import { emailAccessAllowed, tokenHash } from "@/lib/admin-verification";

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function base32(bytes: Buffer) {
  let bits = 0, value = 0, output = "";
  for (const byte of bytes) { value = (value << 8) | byte; bits += 8; while (bits >= 5) { output += alphabet[(value >>> (bits - 5)) & 31]; bits -= 5; } }
  if (bits) output += alphabet[(value << (5 - bits)) & 31];
  return output;
}
function decode32(secret: string) {
  let bits = 0, value = 0; const output: number[] = [];
  for (const char of secret) { const index = alphabet.indexOf(char); if (index < 0) throw Error("Invalid secret"); value = (value << 5) | index; bits += 5; if (bits >= 8) { output.push((value >>> (bits - 8)) & 255); bits -= 8; } }
  return Buffer.from(output);
}
export function totp(secret: string, counter: number) {
  const buffer = Buffer.alloc(8); buffer.writeBigUInt64BE(BigInt(counter));
  const digest = createHmac("sha1", decode32(secret)).update(buffer).digest();
  const offset = digest[19] & 15;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}
export function validCounter(secret: string, code: string, lastCounter = -1, now = Date.now()) {
  if (!/^\d{6}$/.test(code)) return null;
  const counter = Math.floor(now / 30_000);
  for (const step of [counter, counter - 1, counter + 1]) if (step > lastCounter && timingSafeEqual(Buffer.from(totp(secret, step)), Buffer.from(code))) return step;
  return null;
}
function encryptionKey() {
  const key = Buffer.from(process.env.ADMIN_MFA_ENCRYPTION_KEY || "", "base64");
  if (key.length !== 32) throw new AdminPasswordError("Autenticador temporariamente indisponível. Contate o administrador.", 503);
  return key;
}
export function encryptSecret(secret: string, adminId: string) {
  const iv = randomBytes(12), cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  cipher.setAAD(Buffer.from(`ka-admin-mfa:${adminId}`));
  const data = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), data.toString("base64url")].join(".");
}
export function decryptSecret(value: string, adminId: string) {
  const [version, iv, tag, encrypted] = value.split(".");
  if (version !== "v1") throw Error("Invalid encrypted secret");
  const cipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(iv, "base64url"));
  cipher.setAAD(Buffer.from(`ka-admin-mfa:${adminId}`)); cipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([cipher.update(Buffer.from(encrypted, "base64url")), cipher.final()]).toString("utf8");
}
export const newRecoveryCodes = () => Array.from({ length: 10 }, () => randomBytes(16).toString("hex").match(/.{1,8}/g)!.join("-"));
export const recoveryHash = (id: string, code: string) => tokenHash(`ka-mfa-recovery:${id}:${code.replace(/-/g, "").toLowerCase()}`);
export function mfaProof(a: Pick<Admin, "id" | "mfaSecretEncrypted" | "mfaLastCounter" | "mfaRecoveryCodeHashes">, code: string) {
  if (!a.mfaSecretEncrypted) throw new AdminPasswordError("Código inválido.", 401);
  const counter = validCounter(decryptSecret(a.mfaSecretEncrypted, a.id), code, a.mfaLastCounter);
  if (counter !== null) return { where: { mfaLastCounter: a.mfaLastCounter }, data: { mfaLastCounter: counter } };
  const hash = recoveryHash(a.id, code);
  if (/^[a-fA-F0-9-]{32,36}$/.test(code) && a.mfaRecoveryCodeHashes.includes(hash)) return { where: { mfaRecoveryCodeHashes: { equals: a.mfaRecoveryCodeHashes } }, data: { mfaRecoveryCodeHashes: a.mfaRecoveryCodeHashes.filter(item => item !== hash) } };
  throw new AdminPasswordError("Código inválido ou já utilizado.", 401);
}
export const adminCookie = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/" };
export function adminLoginResponse(a: Pick<Admin, "id" | "name" | "email" | "role" | "sessionVersion" | "permissions" | "mustChangePassword">, mfaVerified = false, rememberMe = false) {
  const token = signAdminToken({ id: a.id, email: a.email, role: a.role, sessionVersion: a.sessionVersion, permissions: effectivePermissions(a.role, a.permissions), mfaVerified });
  const response = NextResponse.json({ data: { token, admin: { id: a.id, name: a.name, email: a.email, role: a.role, mustChangePassword: a.mustChangePassword } } }, { headers: { "Cache-Control": "private, no-store" } });
  // Keep the existing 24-hour JWT limit. Without opt-in, no persistent expiry.
  response.cookies.set("ka-admin-token", token, { ...adminCookie, ...(rememberMe ? { maxAge: 86400 } : {}) });
  response.cookies.set("ka-admin-mfa", "", { ...adminCookie, maxAge: 0 });
  return response;
}
export async function createMfaChallenge(a: Admin, rememberMe = false) {
  const nonce = randomBytes(32).toString("base64url");
  await prisma.$transaction(async tx => {
    await tx.adminMfaChallenge.deleteMany({ where: { OR: [{ adminId: a.id }, { expiresAt: { lt: new Date() } }] } });
    await tx.adminMfaChallenge.create({ data: { id: tokenHash(nonce), adminId: a.id, sessionVersion: a.sessionVersion, expiresAt: new Date(Date.now() + 5 * 60_000) } });
  });
  const token = jwt.sign({ purpose: "admin-mfa", nonce, rememberMe }, process.env.JWT_SECRET! + "-admin-mfa", { algorithm: "HS256", expiresIn: "5m" });
  const response = NextResponse.json({ data: { mfaRequired: true } }, { headers: { "Cache-Control": "private, no-store" } });
  response.cookies.set("ka-admin-mfa", token, { ...adminCookie, maxAge: 300 });
  response.cookies.set("ka-admin-token", "", { ...adminCookie, maxAge: 0 });
  return response;
}
export async function completeMfaChallenge(token: string, code: string) {
  let nonce: string;
  let rememberMe = false;
  try { const p = jwt.verify(token, process.env.JWT_SECRET! + "-admin-mfa", { algorithms: ["HS256"] }) as { purpose: string; nonce: string; rememberMe?: boolean }; if (p.purpose !== "admin-mfa" || !p.nonce) throw Error(); nonce = p.nonce; rememberMe = p.rememberMe === true; }
  catch { throw new AdminPasswordError("Entre novamente. A confirmação expirou.", 401); }
  const challenge = await prisma.adminMfaChallenge.findUnique({ where: { id: tokenHash(nonce) }, include: { admin: true } });
  const a = challenge?.admin;
  if (!challenge || challenge.expiresAt <= new Date() || !a?.active || !emailAccessAllowed(a) || !a.mfaEnabledAt || a.sessionVersion !== challenge.sessionVersion) throw new AdminPasswordError("Entre novamente. A confirmação expirou.", 401);
  const proof = mfaProof(a, code);
  await prisma.$transaction(async tx => {
    const consumed = await tx.adminMfaChallenge.deleteMany({ where: { id: challenge.id, expiresAt: { gt: new Date() } } });
    if (consumed.count !== 1) throw new AdminPasswordError("Confirmação já utilizada.", 401);
    const updated = await tx.admin.updateMany({ where: { id: a.id, active: true, sessionVersion: a.sessionVersion, mfaEnabledAt: a.mfaEnabledAt, ...proof.where }, data: { ...proof.data, lastLoginAt: new Date() } });
    if (updated.count !== 1) throw new AdminPasswordError("Entre novamente para continuar.", 401);
  });
  return { admin: a, rememberMe };
}
