import { randomBytes, createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { sendTransactionalEmail } from "@/lib/email/resend";
import { writeAdminAudit } from "@/lib/admin-audit";
import { AdminPasswordError, clearAdminRecovery } from "@/lib/admin-password";

export const tokenHash = (value: string) => createHash("sha256").update(value).digest("hex");
export const emailAccessAllowed = (a: { emailVerifiedAt?: Date | null; emailVerificationRequired?: boolean }) => Boolean(a.emailVerifiedAt || a.emailVerificationRequired === false);
export const clearInvite = { inviteTokenHash: null, inviteExpiresAt: null, inviteSessionVersion: null, invitePurpose: null };
export const clearConfirmation = { confirmationTokenHash: null, confirmationExpiresAt: null };
export const teamSelect = { id: true, name: true, email: true, role: true, permissions: true, active: true, emailVerifiedAt: true, emailVerificationRequired: true, inviteSentAt: true, invitedAt: true, lastLoginAt: true, createdAt: true } as const;
export const recipientSelect = { id: true, name: true, email: true, active: true, types: true, emailVerifiedAt: true, confirmationSentAt: true } as const;

// Only explicit token hashes cross the persistence boundary. No commercial details in these messages.
export async function sendVerification(id: string, kind: "INVITE" | "VERIFY" | "RECIPIENT") {
  const recipient = kind === "RECIPIENT";
  const a = recipient ? await prisma.adminEmailRecipient.findUnique({ where: { id } }) : await prisma.admin.findUnique({ where: { id } });
  if (!a?.active || a.emailVerifiedAt) return;
  const token = randomBytes(32).toString("base64url"), hash = tokenHash(token);
  const expires = new Date(Date.now() + 24 * 60 * 60_000);
  const changed = recipient
    ? await prisma.adminEmailRecipient.updateMany({ where: { id, email: a.email, active: true, emailVerifiedAt: null }, data: { confirmationTokenHash: hash, confirmationExpiresAt: expires, confirmationSentAt: new Date() } })
    : await prisma.admin.updateMany({ where: { id, email: a.email, active: true, emailVerifiedAt: null, sessionVersion: (a as { sessionVersion: number }).sessionVersion }, data: { inviteTokenHash: hash, inviteExpiresAt: expires, inviteSessionVersion: (a as { sessionVersion: number }).sessionVersion, invitePurpose: kind, inviteSentAt: new Date() } });
  if (changed.count !== 1) return;
  const link = `https://kabijoux.com.br/admin/login/confirmar#token=${token}&kind=${kind}`;
  const explanation = recipient ? "Confirme que deseja receber notificações comerciais da KA Bijoux neste endereço. Isso não cria conta nem dá acesso ao painel." : kind === "VERIFY" ? "Confirme seu endereço administrativo. Sua senha atual será preservada." : "Você recebeu um convite individual para a equipe KA Bijoux. Confirme seu endereço e crie sua própria senha para acessar o painel.";
  const permanentLogin = "https://kabijoux.com.br/admin/login";
  const bookmarkAdvice = "Salve esse endereço nos favoritos do celular ou computador para utilizar o painel no dia a dia. Após confirmar seu e-mail e criar sua senha, use esse endereço permanente para entrar com suas credenciais.";
  const accessText = recipient ? "" : `\n\nSeu endereço permanente de acesso ao painel administrativo:\n${permanentLogin}\n\n${bookmarkAdvice}`;
  const accessHtml = recipient ? "" : `<hr style="border:0;border-top:1px solid #fce7ef;margin:24px 0"><p><strong>Seu endereço permanente de acesso ao painel administrativo:</strong><br><a href="${permanentLogin}" style="overflow-wrap:anywhere">${permanentLogin}</a></p><p>${bookmarkAdvice}</p>`;
  const buttonLabel = kind === "INVITE" ? "Confirmar e-mail e criar senha" : "Confirmar endereço";
  const buttonStyle = recipient ? "" : ' style="display:inline-block;background:#ff4d6d;color:white;padding:14px 20px;border-radius:10px;text-decoration:none"';
  const result = await sendTransactionalEmail({ to: a.email, subject: recipient ? "KA Bijoux — Confirmar recebimento de notificações" : "KA Bijoux — Confirme seu e-mail administrativo", text: `${explanation}\n\n${link}\n\nLink de uso único, válido por 24 horas. Se não reconhecer a solicitação, ignore.${accessText}`, html: `<html lang="pt-BR"><body style="font-family:Arial;background:#fff5f7;padding:24px"><main style="background:white;padding:24px;max-width:560px;margin:auto;border-radius:16px"><h1 style="color:#ff4d6d">KA Bijoux</h1><p>${explanation}</p><p><a href="${link}"${buttonStyle}>${buttonLabel}</a></p><p>Uso único. Validade: 24 horas. Se não reconhecer, ignore.</p>${accessHtml}</main></body></html>`, idempotencyKey: `admin-verification/${hash}`, tags: [{ name: "flow", value: "admin-verification" }] });
  if (!result.ok) {
    if (recipient) await prisma.adminEmailRecipient.updateMany({ where: { id, confirmationTokenHash: hash }, data: clearConfirmation });
    else await prisma.admin.updateMany({ where: { id, inviteTokenHash: hash }, data: clearInvite });
  }
  await writeAdminAudit(null, null, result.ok ? "verification.email_sent" : "verification.email_failed", recipient ? "admin_email_recipient" : "admin", id, result.ok ? { providerId: result.providerId, kind } : { reason: result.reason, kind });
}

export async function confirmVerification(token: string, kind: "INVITE" | "VERIFY" | "RECIPIENT", password?: string) {
  const hash = tokenHash(token), now = new Date();
  const invalid = () => new AdminPasswordError("Link inválido, expirado ou já utilizado. Solicite um novo convite ao administrador.", 400);
  if (kind === "RECIPIENT") {
    const a = await prisma.adminEmailRecipient.updateMany({ where: { confirmationTokenHash: hash, confirmationExpiresAt: { gt: now }, active: true, emailVerifiedAt: null }, data: { emailVerifiedAt: now, ...clearConfirmation } });
    if (a.count !== 1) throw invalid();
    await writeAdminAudit(null, null, "verification.recipient_confirmed", "admin_email_recipient", undefined);
    return;
  }
  const a = await prisma.admin.findUnique({ where: { inviteTokenHash: hash } });
  if (!a?.active || a.emailVerifiedAt || a.invitePurpose !== kind || !a.inviteExpiresAt || a.inviteExpiresAt <= now || a.inviteSessionVersion !== a.sessionVersion || (kind === "INVITE" && !password)) throw invalid();
  const passwordHash = kind === "INVITE" ? await bcrypt.hash(password!, 12) : undefined;
  await prisma.$transaction(async tx => {
    const changed = await tx.admin.updateMany({ where: { id: a.id, active: true, emailVerifiedAt: null, inviteTokenHash: hash, invitePurpose: kind, inviteExpiresAt: { gt: new Date() }, sessionVersion: a.sessionVersion, inviteSessionVersion: a.sessionVersion }, data: { emailVerifiedAt: now, emailVerificationRequired: true, ...clearInvite, ...(passwordHash ? { password: passwordHash, mustChangePassword: false, passwordChangedAt: now, sessionVersion: { increment: 1 }, ...clearAdminRecovery, mfaPendingSecretEncrypted: null, mfaPendingExpiresAt: null } : {}) } });
    if (changed.count !== 1) throw invalid();
    if (passwordHash) {
      await tx.adminPushSubscription.updateMany({ where: { adminId: a.id }, data: { active: false } });
      await tx.adminRealtimeTicket.deleteMany({ where: { adminId: a.id } });
      await tx.adminMfaChallenge.deleteMany({ where: { adminId: a.id } });
    }
  });
  await writeAdminAudit(null, { id: a.id, email: a.email }, "verification.admin_confirmed", "admin", a.id, { kind });
}
