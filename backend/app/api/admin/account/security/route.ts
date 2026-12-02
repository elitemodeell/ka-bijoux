import { after, NextRequest } from "next/server";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminPasswordError, checkAdminPasswordOrigin, passwordError, passwordResponse } from "@/lib/admin-password";
import { sendVerification } from "@/lib/admin-verification";
import { base32, decryptSecret, encryptSecret, mfaProof, newRecoveryCodes, recoveryHash, validCounter, adminCookie } from "@/lib/admin-mfa";
import { rateLimit } from "@/lib/ratelimit";
import { writeAdminAudit } from "@/lib/admin-audit";
export const maxDuration = 60;
export async function GET(request: NextRequest) {
  try {
    const a = await requireAdmin(request);
    const remaining = await prisma.admin.findUnique({ where: { id: a.id }, select: { mfaRecoveryCodeHashes: true } });
    return passwordResponse({ verified: Boolean(a.emailVerifiedAt), transition: !a.emailVerificationRequired, mfaEnabled: Boolean(a.mfaEnabledAt), recoveryCodesRemaining: remaining?.mfaRecoveryCodeHashes.length ?? 0, mfaAvailable: Boolean(process.env.ADMIN_MFA_ENCRYPTION_KEY) });
  } catch (error) { return passwordError(error); }
}
export async function POST(request: NextRequest) {
  try {
    checkAdminPasswordOrigin(request);
    const actor = await requireAdmin(request);
    if (actor.mustChangePassword) throw new AdminPasswordError("Altere sua senha temporária primeiro.", 403);
    const limited = await rateLimit(request, { limit: 5, windowMs: 15 * 60_000, keyPrefix: "admin-own-security", failClosed: true }, actor.id);
    if (limited) return limited;
    const input = z.object({ action: z.enum(["verify-email", "setup", "enable", "disable", "recovery-codes"]), currentPassword: z.string().min(1).max(200), code: z.string().trim().min(6).max(36).optional() }).strict().parse(await request.json());
    const a = await prisma.admin.findUniqueOrThrow({ where: { id: actor.id } });
    if (!await bcrypt.compare(input.currentPassword, a.password)) throw new AdminPasswordError("Senha atual incorreta.", 422);
    if (a.sessionVersion !== actor.sessionVersion) throw new AdminPasswordError("Entre novamente.", 401);
    if (input.action === "verify-email") {
      if (!a.emailVerifiedAt) after(() => sendVerification(a.id, "VERIFY"));
      return passwordResponse({ queued: true });
    }
    if (input.action === "setup") {
      if (a.mfaEnabledAt) throw new AdminPasswordError("O autenticador já está ativo.", 409);
      const secret = base32(randomBytes(20));
      const updated = await prisma.admin.updateMany({ where: { id: a.id, active: true, password: a.password, sessionVersion: a.sessionVersion, mfaEnabledAt: null }, data: { mfaPendingSecretEncrypted: encryptSecret(secret, a.id), mfaPendingExpiresAt: new Date(Date.now() + 10 * 60_000), mfaPendingSessionVersion: a.sessionVersion } });
      if (updated.count !== 1) throw new AdminPasswordError("Entre novamente.", 401);
      return passwordResponse({ secret, uri: `otpauth://totp/${encodeURIComponent(`KA Bijoux:${a.email}`)}?secret=${secret}&issuer=KA%20Bijoux&algorithm=SHA1&digits=6&period=30` });
    }
    const codes = input.action === "disable" ? [] : newRecoveryCodes();
    await prisma.$transaction(async tx => {
      if (input.action === "enable") {
        if (a.mfaEnabledAt || !a.mfaPendingSecretEncrypted || !a.mfaPendingExpiresAt || a.mfaPendingExpiresAt <= new Date() || a.mfaPendingSessionVersion !== a.sessionVersion) throw new AdminPasswordError("Configuração expirada. Inicie novamente.", 400);
        const counter = validCounter(decryptSecret(a.mfaPendingSecretEncrypted, a.id), input.code || "");
        if (counter === null) throw new AdminPasswordError("Código inválido.", 422);
        const changed = await tx.admin.updateMany({ where: { id: a.id, active: true, password: a.password, sessionVersion: a.sessionVersion, mfaEnabledAt: null, mfaPendingSecretEncrypted: a.mfaPendingSecretEncrypted, mfaPendingExpiresAt: { gt: new Date() } }, data: { mfaEnabledAt: new Date(), mfaSecretEncrypted: a.mfaPendingSecretEncrypted, mfaLastCounter: counter, mfaRecoveryCodeHashes: codes.map(code => recoveryHash(a.id, code)), mfaPendingSecretEncrypted: null, mfaPendingExpiresAt: null, mfaPendingSessionVersion: null, sessionVersion: { increment: 1 } } });
        if (changed.count !== 1) throw new AdminPasswordError("Entre novamente.", 401);
      } else {
        if (!a.mfaEnabledAt) throw new AdminPasswordError("Autenticador não está ativo.", 409);
        const proof = mfaProof(a, input.code || "");
        const changed = await tx.admin.updateMany({ where: { id: a.id, active: true, password: a.password, sessionVersion: a.sessionVersion, mfaEnabledAt: a.mfaEnabledAt, ...proof.where }, data: { ...proof.data, mfaRecoveryCodeHashes: codes.map(code => recoveryHash(a.id, code)), ...(input.action === "disable" ? { mfaEnabledAt: null, mfaSecretEncrypted: null, mfaLastCounter: -1 } : {}), mfaPendingSecretEncrypted: null, mfaPendingExpiresAt: null, mfaPendingSessionVersion: null, sessionVersion: { increment: 1 } } });
        if (changed.count !== 1) throw new AdminPasswordError("Entre novamente.", 401);
      }
      await tx.adminMfaChallenge.deleteMany({ where: { adminId: a.id } });
      await tx.adminRealtimeTicket.deleteMany({ where: { adminId: a.id } });
      await tx.adminPushSubscription.updateMany({ where: { adminId: a.id }, data: { active: false } });
    });
    await writeAdminAudit(request, actor, `admin.mfa_${input.action}`, "admin", a.id);
    const response = passwordResponse({ saved: true, recoveryCodes: codes, loginRequired: true });
    response.cookies.set("ka-admin-token", "", { ...adminCookie, maxAge: 0 });
    return response;
  } catch (error) { return passwordError(error); }
}
