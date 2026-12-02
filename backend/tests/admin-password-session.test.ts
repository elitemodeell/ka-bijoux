import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
vi.hoisted(() => { process.env.JWT_SECRET = "admin-password-session-test-secret-only"; });
const mocks = vi.hoisted(() => ({ admin: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { admin: { findUnique: mocks.admin } } }));
vi.mock("@/lib/supabase-auth", () => ({ getSupabaseUser: vi.fn(), isSupabaseAuthTransitionEnabled: () => false }));
import { requireAdmin, signAdminToken } from "@/lib/auth";
const account = { id: "staff", name: "TESTE", email: "staff@example.invalid", role: "EMPLOYEE", active: true, permissions: ["orders.view"], sessionVersion: 1, mustChangePassword: true };
function request(path: string) { return new NextRequest(`https://kabijoux.com.br${path}`, { headers: { cookie: `ka-admin-token=${signAdminToken(account)}` } }); }
beforeEach(() => { mocks.admin.mockResolvedValue(account); });
describe("mandatory first password change backend gate", () => {
  it("blocks direct API and self-service access by unverified accounts", async () => {
    mocks.admin.mockResolvedValue({ ...account, mustChangePassword: false, emailVerificationRequired: true, emailVerifiedAt: null });
    for (const path of ["/api/admin/me", "/api/admin/orders", "/api/admin/account/password", "/api/admin/account/security"]) await expect(requireAdmin(request(path))).rejects.toThrow("não autorizado");
  });
  it("blocks a password-only token after authenticator enrollment", async () => {
    mocks.admin.mockResolvedValue({ ...account, mustChangePassword: false, mfaEnabledAt: new Date() });
    await expect(requireAdmin(request("/api/admin/me"))).rejects.toThrow("não autorizado");
    const token = signAdminToken({ ...account, mfaVerified: true });
    await expect(requireAdmin(new NextRequest("https://kabijoux.com.br/api/admin/me", { headers: { cookie: `ka-admin-token=${token}` } }))).resolves.toMatchObject({ id: "staff" });
  });
  it("blocks a direct business API even with a valid role and session", async () => {
    await expect(requireAdmin(request("/api/admin/orders/123"))).rejects.toThrow("Troca de senha obrigatória");
  });
  it("allows only session inspection and changing own password", async () => {
    await expect(requireAdmin(request("/api/admin/me"))).resolves.toMatchObject({ mustChangePassword: true });
    await expect(requireAdmin(request("/api/admin/account/password"))).resolves.toMatchObject({ id: "staff" });
    await expect(requireAdmin(request("/api/admin/account/password/other"))).rejects.toThrow("obrigatória");
  });
  it("keeps the original permissions after completing the first change", async () => {
    mocks.admin.mockResolvedValue({ ...account, mustChangePassword: false });
    await expect(requireAdmin(request("/api/admin/orders/123"))).resolves.toMatchObject({ permissions: ["orders.view"] });
    await expect(requireAdmin(request("/api/admin/team"))).rejects.toThrow("Acesso proibido");
  });
  it("rejects sessions revoked by a password change", async () => {
    mocks.admin.mockResolvedValue({ ...account, sessionVersion: 2 });
    await expect(requireAdmin(request("/api/admin/account/password"))).rejects.toThrow("Sessão revogada");
  });
});
