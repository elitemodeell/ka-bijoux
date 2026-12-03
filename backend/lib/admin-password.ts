import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendTransactionalEmail } from "@/lib/email/resend";
import { writeAdminAudit } from "@/lib/admin-audit";
import { adminPasswordIssue } from "@/lib/admin-password-policy";

export const adminNewPassword = z.string().superRefine((value, context) => {
  const message = adminPasswordIssue(value);
  if (message) context.addIssue({ code: "custom", message });
});
export const newPasswordFields = { newPassword: adminNewPassword, confirmPassword: z.string().max(72) };
export const passwordsMatch = (input: { newPassword: string; confirmPassword: string }) => input.newPassword === input.confirmPassword;
export const hashAdminResetToken = (token: string) => createHash("sha256").update(token).digest("hex");
export const clearAdminRecovery = { passwordResetTokenHash: null, passwordResetExpiresAt: null, passwordResetSessionVersion: null };

export class AdminPasswordError extends Error {
  constructor(message: string, public status: number) { super(message); }
}
export function checkAdminPasswordOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if ((origin && origin !== request.nextUrl.origin) || request.headers.get("sec-fetch-site") === "cross-site") throw new AdminPasswordError("Solicitação não autorizada.", 403);
}
export function passwordResponse(data: unknown, status = 200) {
  return NextResponse.json({ data }, { status, headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });
}
export function passwordError(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  const status = error instanceof AdminPasswordError ? error.status : error instanceof z.ZodError ? 422 : ["Acesso não autorizado", "Admin não encontrado", "Sessão revogada"].includes(message) ? 401 : 500;
  return NextResponse.json({ error: error instanceof AdminPasswordError ? error.message : error instanceof z.ZodError ? error.issues[0].message : status === 401 ? "Entre novamente para continuar." : "Não foi possível concluir. Tente novamente." }, { status, headers: { "Cache-Control": "private, no-store" } });
}

// Compare-and-swap prevents token replay and concurrent changes from overwriting
// a newer password, role/session revocation or deactivation.
export async function replaceAdminPassword(account: { id: string; password: string; sessionVersion: number }, newPassword: string, recoveryHash?: string) {
  if (await bcrypt.compare(newPassword, account.password)) throw new AdminPasswordError("Escolha uma senha diferente da atual.", 422);
  const hash = await bcrypt.hash(newPassword, 12);
  await prisma.$transaction(async tx => {
    const updated = await tx.admin.updateMany({ where: {
      id: account.id, active: true, password: account.password, sessionVersion: account.sessionVersion,
      OR: [{ emailVerifiedAt: { not: null } }, { emailVerificationRequired: false }],
      ...(recoveryHash ? { passwordResetTokenHash: recoveryHash, passwordResetExpiresAt: { gt: new Date() }, passwordResetSessionVersion: account.sessionVersion } : {}),
    }, data: { password: hash, mustChangePassword: false, passwordChangedAt: new Date(), sessionVersion: { increment: 1 }, ...clearAdminRecovery } });
    if (updated.count !== 1) throw new AdminPasswordError("A solicitação expirou ou o acesso foi alterado. Entre novamente ou solicite outro link.", 400);
    await tx.adminPushSubscription.updateMany({ where: { adminId: account.id }, data: { active: false } });
    await tx.adminRealtimeTicket.deleteMany({ where: { adminId: account.id } });
  });
}

export async function sendAdminPasswordRecovery(email: string) {
  const account = await prisma.admin.findFirst({ where: { email: { equals: email, mode: "insensitive" }, active: true, OR: [{ emailVerifiedAt: { not: null } }, { emailVerificationRequired: false }] }, select: { id: true, email: true, sessionVersion: true } });
  if (!account) return;
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashAdminResetToken(token);
  const updated = await prisma.admin.updateMany({ where: { id: account.id, active: true, sessionVersion: account.sessionVersion }, data: {
    passwordResetTokenHash: tokenHash, passwordResetExpiresAt: new Date(Date.now() + 30 * 60_000), passwordResetSessionVersion: account.sessionVersion,
  } });
  if (updated.count !== 1) return;
  // Fragment never reaches HTTP access logs or Referer headers. No Host-derived link.
  const link = `https://kabijoux.com.br/admin/login/redefinir#token=${token}`;
  const text = `KA Bijoux — Recuperação de acesso administrativo\n\nFoi solicitada uma nova senha para o painel. Acesse ${link}\n\nO link é de uso único e expira em 30 minutos. Se não foi você, ignore este e-mail. Sua senha não foi alterada.`;
  const delivery = await sendTransactionalEmail({ to: account.email, subject: "KA Bijoux — Redefinir senha do painel", text,
    html: `<html lang="pt-BR"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;background:#fff5f7;font-family:Arial,sans-serif;color:#263244"><main style="max-width:560px;margin:24px auto;background:white;padding:28px;border-radius:16px"><h1 style="color:#FF4D6D">KA Bijoux</h1><h2>Redefinir senha do painel</h2><p>Recebemos uma solicitação para recuperar seu acesso administrativo.</p><p><a href="${link}" style="display:inline-block;background:#FF4D6D;color:white;padding:15px 22px;border-radius:10px;text-decoration:none">Definir nova senha</a></p><p>Este link é de uso único e expira em <strong>30 minutos</strong>.</p><p>Se você não solicitou, ignore esta mensagem. Sua senha permanece a mesma.</p></main></body></html>`,
    idempotencyKey: `admin-password-recovery/${tokenHash}`, tags: [{ name: "flow", value: "admin-password-recovery" }],
  });
  if (!delivery.ok) await prisma.admin.updateMany({ where: { id: account.id, passwordResetTokenHash: tokenHash }, data: clearAdminRecovery });
  await writeAdminAudit(null, null, delivery.ok ? "admin.password_recovery_email_sent" : "admin.password_recovery_email_failed", "admin", account.id,
    delivery.ok ? { providerId: delivery.providerId } : { reason: delivery.reason });
}
