import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
const mocks = vi.hoisted(() => ({ findUnique: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn(), txUpdate: vi.fn(), push: vi.fn(), tickets: vi.fn(), compare: vi.fn(), hash: vi.fn(), email: vi.fn(), audit: vi.fn(), actor: vi.fn(), rate: vi.fn(), tasks: [] as Array<() => Promise<void>> }));
vi.mock("next/server", async original => ({ ...await original<typeof import("next/server")>(), after: (task: () => Promise<void>) => mocks.tasks.push(task) }));
vi.mock("@/lib/prisma", () => ({ prisma: {
  admin: { findUnique: mocks.findUnique, findFirst: mocks.findFirst, updateMany: mocks.updateMany },
  $transaction: (task: (tx: unknown) => Promise<void>) => task({ admin: { updateMany: mocks.txUpdate }, adminPushSubscription: { updateMany: mocks.push }, adminRealtimeTicket: { deleteMany: mocks.tickets } }),
} }));
vi.mock("bcryptjs", () => ({ default: { compare: mocks.compare, hash: mocks.hash } }));
vi.mock("@/lib/email/resend", () => ({ sendTransactionalEmail: mocks.email }));
vi.mock("@/lib/admin-audit", () => ({ writeAdminAudit: mocks.audit }));
vi.mock("@/lib/auth", () => ({ requireAdmin: mocks.actor }));
vi.mock("@/lib/ratelimit", () => ({ rateLimit: mocks.rate, RATE_LIMITS: { passwordResetIp: {}, passwordResetAccount: {}, forgotPassword: {} } }));
import { adminNewPassword, hashAdminResetToken, replaceAdminPassword, sendAdminPasswordRecovery } from "@/lib/admin-password";
import { POST as change } from "@/app/api/admin/account/password/route";
import { POST as forgot } from "@/app/api/auth/admin/forgot-password/route";
import { POST as reset } from "@/app/api/auth/admin/reset-password/route";
const password = "Uma frase pessoal segura 2026!";
const token = "a".repeat(43);
const account = { id: "staff-1", email: "staff@example.invalid", password: "old-hash", active: true, sessionVersion: 3, passwordResetExpiresAt: new Date(Date.now() + 30 * 60_000), passwordResetSessionVersion: 3 };
function request(path: string, body: unknown, headers = {}) { return new NextRequest(`https://kabijoux.com.br${path}`, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) }); }
const changeBody = { currentPassword: "temporary-password", newPassword: password, confirmPassword: password };
beforeEach(() => {
  vi.resetAllMocks(); mocks.tasks.length = 0;
  mocks.actor.mockResolvedValue({ id: account.id, email: account.email, sessionVersion: 3, mustChangePassword: true, permissions: [] });
  mocks.findUnique.mockResolvedValue(account); mocks.findFirst.mockResolvedValue(account);
  mocks.updateMany.mockResolvedValue({ count: 1 }); mocks.txUpdate.mockResolvedValue({ count: 1 });
  mocks.hash.mockResolvedValue("new-hash"); mocks.compare.mockImplementation(async (value: string) => value === changeBody.currentPassword);
  mocks.email.mockResolvedValue({ ok: true, providerId: "provider-test" }); mocks.rate.mockResolvedValue(null);
});

describe("administrative password self service", () => {
  it("requires at least 8 characters and rejects bcrypt UTF-8 truncation", () => {
    expect(adminNewPassword.safeParse("short").success).toBe(false);
    expect(adminNewPassword.safeParse("1234567").success).toBe(false);
    for (const value of ["12345678", "abcdefgh", "!!!!!!!!", "ação2026", "a b c d "]) expect(adminNewPassword.safeParse(value).success).toBe(true);
    expect(adminNewPassword.safeParse("a".repeat(72)).success).toBe(true);
    expect(adminNewPassword.safeParse("a".repeat(73)).success).toBe(false);
    expect(adminNewPassword.safeParse("á".repeat(37)).success).toBe(false);
    expect(adminNewPassword.safeParse(password).success).toBe(true);
  });
  it("lets a restricted employee change only their own password and revokes sessions/push", async () => {
    const response = await change(request("/api/admin/account/password", changeBody));
    expect(response.status).toBe(200);
    expect(mocks.txUpdate).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ id: "staff-1", sessionVersion: 3, active: true }), data: expect.objectContaining({ password: "new-hash", mustChangePassword: false, sessionVersion: { increment: 1 }, passwordResetTokenHash: null }) }));
    expect(mocks.push).toHaveBeenCalledWith({ where: { adminId: "staff-1" }, data: { active: false } });
    expect(mocks.tickets).toHaveBeenCalledWith({ where: { adminId: "staff-1" } });
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
    expect(JSON.stringify(mocks.txUpdate.mock.calls)).not.toContain('"role"');
    expect(JSON.stringify(mocks.txUpdate.mock.calls)).not.toContain('"permissions"');
  });
  it("rejects incorrect current password without updating anything", async () => {
    mocks.compare.mockResolvedValue(false);
    expect((await change(request("/api/admin/account/password", changeBody))).status).toBe(422);
    expect(mocks.txUpdate).not.toHaveBeenCalled();
  });
  it("rejects caller-supplied account IDs, roles and confirmation mismatch", async () => {
    expect((await change(request("/api/admin/account/password", { ...changeBody, id: "owner", role: "SUPER_ADMIN" }))).status).toBe(422);
    expect((await change(request("/api/admin/account/password", { ...changeBody, confirmPassword: "different" }))).status).toBe(422);
    expect(mocks.txUpdate).not.toHaveBeenCalled();
  });
  it("rejects cross-site password changes", async () => {
    expect((await change(request("/api/admin/account/password", changeBody, { origin: "https://evil.example" }))).status).toBe(403);
    expect(mocks.actor).not.toHaveBeenCalled();
  });
  it("honors persistent rate limiting before checking the current password", async () => {
    mocks.rate.mockResolvedValue(NextResponse.json({ error: "limited" }, { status: 429 }));
    expect((await change(request("/api/admin/account/password", changeBody))).status).toBe(429);
    expect(mocks.compare).not.toHaveBeenCalled();
  });
  it("rejects a reused password", async () => {
    mocks.compare.mockResolvedValue(true);
    await expect(replaceAdminPassword(account, password)).rejects.toThrow("diferente");
    expect(mocks.txUpdate).not.toHaveBeenCalled();
  });
  it("compare-and-swap refuses replay/concurrent updates before revoking anything", async () => {
    mocks.txUpdate.mockResolvedValue({ count: 0 });
    await expect(replaceAdminPassword(account, password, hashAdminResetToken(token))).rejects.toThrow("expirou");
    expect(mocks.push).not.toHaveBeenCalled();
  });
});

describe("independent administrative email recovery", () => {
  it("returns the same asynchronous response before any account lookup", async () => {
    const response = await forgot(request("/api/auth/admin/forgot-password", { email: "UNKNOWN@example.invalid" }));
    expect(response.status).toBe(202);
    expect(mocks.findFirst).not.toHaveBeenCalled(); expect(mocks.email).not.toHaveBeenCalled();
    mocks.findFirst.mockResolvedValue(null); await mocks.tasks[0]();
    expect(mocks.email).not.toHaveBeenCalled();
    expect((await response.json()).data.message).toContain("conta administrativa ativa");
  });
  it("stores only a hash, binds the link to the session version and sends the existing provider", async () => {
    await sendAdminPasswordRecovery(account.email);
    const message = mocks.email.mock.calls[0][0];
    const raw = message.text.match(/#token=([A-Za-z0-9_-]{43})/)[1];
    expect(message.to).toBe(account.email);
    expect(message.html).toContain("https://kabijoux.com.br/admin/login/redefinir#token=");
    expect(mocks.updateMany.mock.calls[0][0].data).toMatchObject({ passwordResetTokenHash: hashAdminResetToken(raw), passwordResetSessionVersion: 3 });
    expect(JSON.stringify(mocks.audit.mock.calls)).not.toContain(raw);
    expect(message.text).not.toContain(account.password);
  });
  it("does not send to unknown/inactive accounts or sales recipients", async () => {
    mocks.findFirst.mockResolvedValue(null); await sendAdminPasswordRecovery("recipient@example.invalid");
    expect(mocks.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ active: true }) }));
    expect(mocks.email).not.toHaveBeenCalled();
  });
  it("clears only the matching token after an email failure", async () => {
    mocks.email.mockResolvedValue({ ok: false, reason: "network_error" }); await sendAdminPasswordRecovery(account.email);
    expect(mocks.updateMany).toHaveBeenLastCalledWith({ where: { id: account.id, passwordResetTokenHash: expect.any(String) }, data: { passwordResetTokenHash: null, passwordResetExpiresAt: null, passwordResetSessionVersion: null } });
  });
  it("redeems a valid link once with an atomic guarded update", async () => {
    const response = await reset(request("/api/auth/admin/reset-password", { token, newPassword: password, confirmPassword: password }));
    expect(response.status).toBe(200);
    expect(mocks.txUpdate.mock.calls[0][0].where).toMatchObject({ passwordResetTokenHash: hashAdminResetToken(token), passwordResetSessionVersion: 3, passwordResetExpiresAt: { gt: expect.any(Date) } });
    mocks.findUnique.mockResolvedValue(null);
    expect((await reset(request("/api/auth/admin/reset-password", { token, newPassword: password, confirmPassword: password }))).status).toBe(400);
  });
  it.each([
    { ...account, passwordResetExpiresAt: new Date(0) },
    { ...account, active: false },
    { ...account, sessionVersion: 4 },
  ])("rejects expired, disabled or revoked recovery links", async row => {
    mocks.findUnique.mockResolvedValue(row);
    expect((await reset(request("/api/auth/admin/reset-password", { token, newPassword: password, confirmPassword: password }))).status).toBe(400);
    expect(mocks.txUpdate).not.toHaveBeenCalled();
  });
});
