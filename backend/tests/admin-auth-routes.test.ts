import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  bcryptCompare: vi.fn(),
  findFirst: vi.fn(),
  update: vi.fn(),
  signAdminToken: vi.fn(),
  rateLimit: vi.fn(),
}));

vi.mock("bcryptjs", () => ({
  default: { compare: mocks.bcryptCompare },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { admin: { findFirst: mocks.findFirst, update: mocks.update } },
}));

vi.mock("@/lib/auth", () => ({
  signAdminToken: mocks.signAdminToken,
}));
vi.mock("@/lib/ratelimit", () => ({ rateLimit: mocks.rateLimit }));

import { POST as login } from "@/app/api/auth/admin/login/route";
import { POST as logout } from "@/app/api/auth/admin/logout/route";

function loginRequest(body: unknown) {
  return new NextRequest("https://admin.example.com/api/auth/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.signAdminToken.mockReturnValue("signed-admin-token");
  mocks.bcryptCompare.mockResolvedValue(true);
  mocks.findFirst.mockResolvedValue({
    id: "admin-1",
    name: "Administrador",
    email: "admin@kabijoux.com.br",
    password: "password-hash",
    role: "SUPER_ADMIN",
    permissions: [],
    sessionVersion: 1,
    active: true,
    emailVerificationRequired: false,
  });
  mocks.update.mockResolvedValue({});
  mocks.rateLimit.mockResolvedValue(null);
});

describe("admin authentication routes", () => {
  it("normalizes the e-mail, validates the password, and creates a root session cookie", async () => {
    const response = await login(loginRequest({
      email: "  ADMIN@KABIJOUX.COM.BR  ",
      password: "correct-password",
    }));

    expect(response.status).toBe(200);
    expect(mocks.findFirst).toHaveBeenCalledWith({
      where: {
        email: { equals: "admin@kabijoux.com.br", mode: "insensitive" },
        active: true,
      },
    });
    expect(mocks.bcryptCompare).toHaveBeenCalledWith("correct-password", "password-hash");
    expect(await response.json()).toMatchObject({
      data: { admin: { id: "admin-1", email: "admin@kabijoux.com.br" } },
    });
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("ka-admin-token=signed-admin-token");
    expect(cookie).toContain("Path=/");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=lax");
    const session = response.cookies.get("ka-admin-token");
    expect(session?.maxAge).toBeUndefined();
    expect(session?.expires).toBeUndefined();
  });

  it.each([true, false])("honors explicit rememberMe=%s without changing JWT lifetime", async rememberMe => {
    const response = await login(loginRequest({ email: "admin@kabijoux.com.br", password: "correct-password", rememberMe }));
    expect(response.status).toBe(200);
    expect(response.cookies.get("ka-admin-token")?.maxAge).toBe(rememberMe ? 86400 : undefined);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it("rejects string booleans instead of silently persisting the session", async () => {
    const response = await login(loginRequest({ email: "admin@kabijoux.com.br", password: "correct-password", rememberMe: "false" }));
    expect(response.status).toBe(422);
    expect(mocks.findFirst).not.toHaveBeenCalled();
  });

  it("returns a clear authentication failure without creating a session", async () => {
    mocks.bcryptCompare.mockResolvedValue(false);

    const response = await login(loginRequest({
      email: "admin@kabijoux.com.br",
      password: "wrong-password",
    }));

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Credenciais inválidas." });
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("rejects invalid input before querying the database", async () => {
    const response = await login(loginRequest({ email: "invalid", password: "" }));

    expect(response.status).toBe(422);
    expect(mocks.findFirst).not.toHaveBeenCalled();
  });

  it("clears the same root cookie and redirects on the current origin", async () => {
    const request = new NextRequest("https://admin.example.com/api/auth/admin/logout", {
      method: "POST",
    });
    const response = await logout(request);

    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("https://admin.example.com/admin/login");
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("ka-admin-token=");
    expect(cookie).toContain("Path=/");
    expect(cookie).toContain("Max-Age=0");
    expect(response.cookies.get("ka-admin-mfa")?.maxAge).toBe(0);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it("rejects cross-site logout requests", async () => {
    const response = await logout(new NextRequest("https://admin.example.com/api/auth/admin/logout", {
      method: "POST", headers: { origin: "https://other.example.com" },
    }));
    expect(response.status).toBe(403);
    expect(response.headers.get("set-cookie")).toBeNull();
  });
});
