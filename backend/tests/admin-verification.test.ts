import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ find: vi.fn(), update: vi.fn(), txUpdate: vi.fn(), recipient: vi.fn(), recipientUpdate: vi.fn(), push: vi.fn(), tickets: vi.fn(), challenges: vi.fn(), hash: vi.fn(), email: vi.fn(), audit: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: {
  admin: { findUnique: m.find, updateMany: m.update }, adminEmailRecipient: { findUnique: m.recipient, updateMany: m.recipientUpdate },
  $transaction: (task: (tx: unknown) => unknown) => task({ admin: { updateMany: m.txUpdate }, adminPushSubscription: { updateMany: m.push }, adminRealtimeTicket: { deleteMany: m.tickets }, adminMfaChallenge: { deleteMany: m.challenges } }),
} }));
vi.mock("bcryptjs", () => ({ default: { hash: m.hash } }));
vi.mock("@/lib/email/resend", () => ({ sendTransactionalEmail: m.email }));
vi.mock("@/lib/admin-audit", () => ({ writeAdminAudit: m.audit }));
import { confirmVerification, sendVerification, tokenHash } from "@/lib/admin-verification";
const token = "x".repeat(43), hash = tokenHash(token);
const account = { id: "staff", email: "staff@example.invalid", active: true, emailVerifiedAt: null, emailVerificationRequired: true, sessionVersion: 4, inviteSessionVersion: 4, inviteTokenHash: hash, invitePurpose: "INVITE", inviteExpiresAt: new Date(Date.now() + 86400000) };
beforeEach(() => {
  vi.resetAllMocks(); m.find.mockResolvedValue(account); m.recipient.mockResolvedValue({ id: "recipient", email: "recipient@example.invalid", active: true, emailVerifiedAt: null });
  m.update.mockResolvedValue({ count: 1 }); m.txUpdate.mockResolvedValue({ count: 1 }); m.recipientUpdate.mockResolvedValue({ count: 1 });
  m.hash.mockResolvedValue("chosen-password-hash"); m.email.mockResolvedValue({ ok: true, providerId: "provider-id" });
});
describe("individual mailbox confirmation", () => {
  it.each(["EMPLOYEE", "MANAGER"])("automatically includes permanent access and bookmark advice in %s invitations", async role => {
    m.find.mockResolvedValue({ ...account, role });
    await sendVerification("staff", "INVITE");
    expect(m.email).toHaveBeenCalledOnce();
    const mail = m.email.mock.calls[0][0];
    for (const content of [mail.text, mail.html]) {
      expect(content).toContain("Seu endereço permanente de acesso ao painel administrativo:");
      expect(content).toContain("https://kabijoux.com.br/admin/login");
      expect(content).toContain("favoritos do celular ou computador");
    }
    expect(mail.html).toContain('href="https://kabijoux.com.br/admin/login"');
    expect(mail.html).toContain("Confirmar e-mail e criar senha");
    expect(mail.text).toContain("Link de uso único, válido por 24 horas");
    expect(mail.html).toMatch(/#token=[A-Za-z0-9_-]{43}&kind=INVITE/);
  });
  it("never includes the permanent administrative login or bookmark advice in commercial mailbox confirmation emails", async () => {
    await sendVerification("recipient", "RECIPIENT");
    const mail = m.email.mock.calls[0][0];
    expect(mail.html).not.toContain('href="https://kabijoux.com.br/admin/login"');
    for (const content of [mail.text, mail.html]) {
      expect(content).not.toContain("Seu endereço permanente");
      expect(content).not.toContain("favoritos");
      expect(content).not.toMatch(/https:\/\/kabijoux\.com\.br\/admin\/login(?:[\s"<]|$)/);
      expect(content).toContain("Isso não cria conta nem dá acesso ao painel.");
    }
    expect(mail.html).toMatch(/#token=[A-Za-z0-9_-]{43}&kind=RECIPIENT/);
    expect(m.find).not.toHaveBeenCalled();
  });
  it("emails a 24-hour fragment token and stores only its hash bound to session version", async () => {
    const before = Date.now(); await sendVerification("staff", "INVITE");
    const mail = m.email.mock.calls[0][0], stored = m.update.mock.calls[0][0];
    const t = mail.text.match(/#token=([A-Za-z0-9_-]{43})/)[1];
    expect(stored.data.inviteTokenHash).toBe(tokenHash(t)); expect(stored.data.inviteSessionVersion).toBe(4);
    expect(stored.data.inviteExpiresAt.getTime() - before).toBeGreaterThanOrEqual(86400000);
    expect(stored.data.inviteExpiresAt.getTime() - before).toBeLessThan(86401000);
    expect(JSON.stringify(m.update.mock.calls)).not.toContain(t);
    expect(JSON.stringify(m.audit.mock.calls)).not.toContain(t);
    expect(mail.text).not.toContain("chosen-password");
  });
  it("creates the employee's chosen password only on successful atomic redemption", async () => {
    await confirmVerification(token, "INVITE", "Chosen safe password!");
    expect(m.hash).toHaveBeenCalledWith("Chosen safe password!", 12);
    const update = m.txUpdate.mock.calls[0][0];
    expect(update.where).toMatchObject({ inviteTokenHash: hash, invitePurpose: "INVITE", sessionVersion: 4, inviteSessionVersion: 4, active: true, emailVerifiedAt: null });
    expect(update.data).toMatchObject({ password: "chosen-password-hash", emailVerificationRequired: true, emailVerifiedAt: expect.any(Date), inviteTokenHash: null, mustChangePassword: false, sessionVersion: { increment: 1 }, passwordResetTokenHash: null });
    expect(update.data.role).toBeUndefined(); expect(update.data.permissions).toBeUndefined(); expect(update.data.mfaSecretEncrypted).toBeUndefined();
    expect(m.push).toHaveBeenCalled(); expect(m.tickets).toHaveBeenCalled(); expect(m.challenges).toHaveBeenCalled();
  });
  it.each([null, { ...account, active: false }, { ...account, emailVerifiedAt: new Date() }, { ...account, inviteSessionVersion: 3 }, { ...account, inviteExpiresAt: new Date(0) }, { ...account, invitePurpose: "VERIFY" }])("rejects invalid, expired, revoked or wrong-purpose invites", async a => {
    m.find.mockResolvedValue(a); await expect(confirmVerification(token, "INVITE", "Chosen safe password!")).rejects.toThrow("Link inválido"); expect(m.txUpdate).not.toHaveBeenCalled();
  });
  it("a racing second redemption cannot overwrite the first password", async () => {
    m.txUpdate.mockResolvedValue({ count: 0 }); await expect(confirmVerification(token, "INVITE", "Chosen safe password!")).rejects.toThrow("Link inválido"); expect(m.push).not.toHaveBeenCalled();
  });
  it("principal confirmation preserves current password, MFA and session", async () => {
    m.find.mockResolvedValue({ ...account, invitePurpose: "VERIFY", emailVerificationRequired: false });
    await confirmVerification(token, "VERIFY");
    const data = m.txUpdate.mock.calls[0][0].data;
    expect(data.password).toBeUndefined(); expect(data.sessionVersion).toBeUndefined(); expect(data.mfaSecretEncrypted).toBeUndefined(); expect(data.emailVerifiedAt).toBeInstanceOf(Date);
    expect(m.hash).not.toHaveBeenCalled(); expect(m.push).not.toHaveBeenCalled();
  });
  it("recipient confirmation never reads, creates or authenticates an administrative account", async () => {
    await confirmVerification(token, "RECIPIENT");
    expect(m.recipientUpdate).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ confirmationTokenHash: hash, active: true, emailVerifiedAt: null }), data: expect.objectContaining({ emailVerifiedAt: expect.any(Date), confirmationTokenHash: null }) }));
    expect(m.find).not.toHaveBeenCalled(); expect(m.txUpdate).not.toHaveBeenCalled(); expect(m.hash).not.toHaveBeenCalled();
  });
  it("recipient token replay and expired tokens produce a generic error", async () => {
    m.recipientUpdate.mockResolvedValue({ count: 0 }); await expect(confirmVerification(token, "RECIPIENT")).rejects.toThrow("Link inválido");
  });
  it("provider failure invalidates only the failed token, not a newer invitation", async () => {
    m.email.mockResolvedValue({ ok: false, reason: "network_error" }); await sendVerification("staff", "INVITE");
    const first = m.update.mock.calls[0][0]; expect(m.update.mock.calls[1][0]).toMatchObject({ where: { id: "staff", inviteTokenHash: first.data.inviteTokenHash }, data: { inviteTokenHash: null } });
  });
});
