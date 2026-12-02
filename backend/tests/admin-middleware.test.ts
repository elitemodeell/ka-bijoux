import jwt from "jsonwebtoken";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "@/middleware";

const SECRET = "test-admin-secret-with-at-least-32-characters";

function request(path: string, token?: string) {
  return new NextRequest(`https://admin.example.com${path}`, {
    headers: token ? { cookie: `ka-admin-token=${token}` } : undefined,
  });
}

function token(options: jwt.SignOptions = {}) {
  return jwt.sign(
    { id: "admin-1", email: "admin@kabijoux.com.br", role: "SUPER_ADMIN", sessionVersion: 1, permissions: ["dashboard.view"] },
    `${SECRET}-admin`,
    { algorithm: "HS256", expiresIn: "1h", ...options }
  );
}

beforeEach(() => {
  vi.stubEnv("JWT_SECRET", SECRET);
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { permissions: ["dashboard.view"] } }), { status: 200, headers: { "Content-Type": "application/json" } })));
});

describe("admin middleware session validation", () => {
  it("redirects temporary-password sessions to My account even for direct URLs", async () => {
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => new Response(JSON.stringify({ data: { mustChangePassword: true, permissions: [] } }), { status: 200 })));
    const response = await middleware(request("/admin/dashboard", token()));
    expect(response.headers.get("location")).toBe("https://admin.example.com/admin/minha-conta");
    expect((await middleware(request("/admin/minha-conta", token()))).status).toBe(200);
  });
  it("allows a correctly signed, unexpired admin session", async () => {
    const response = await middleware(request("/admin/dashboard", token()));

    expect(response.status).toBe(200);
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("rejects a token signed with another secret", async () => {
    const forged = jwt.sign(
      { id: "admin-1", email: "admin@kabijoux.com.br", role: "SUPER_ADMIN", sessionVersion: 1, permissions: ["dashboard.view"] },
      "wrong-secret",
      { algorithm: "HS256", expiresIn: "1h" }
    );
    const response = await middleware(request("/admin/dashboard", forged));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://admin.example.com/admin/login");
    expect(response.headers.get("set-cookie")).toContain("ka-admin-token=");
  });

  it("rejects an expired session", async () => {
    const response = await middleware(request("/admin/dashboard", token({ expiresIn: -1 })));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://admin.example.com/admin/login");
  });

  it("keeps the login page public", async () => {
    const response = await middleware(request("/admin/login"));

    expect(response.status).toBe(200);
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });
});
