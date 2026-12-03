import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// Real routes, password hashes and signed sessions; no database or email side effects.
const fixture = vi.hoisted(() => {
  process.env.JWT_SECRET = "invitation-login-regression-only";
  return { account: {} as Record<string, any>, challenges: new Map<string, any>(), email: vi.fn(), audit: vi.fn(), rate: vi.fn() };
});
vi.mock("@/lib/prisma", () => {
  const matches = (row: Record<string, any>, where: Record<string, any>): boolean => Object.entries(where).every(([key, value]) => {
    if (key === "OR") return value.some((option: Record<string, any>) => matches(row, option));
    if (value instanceof Date) return row[key]?.getTime() === value.getTime();
    if (value && typeof value === "object" && !(value instanceof Date)) {
      if ("gt" in value) return row[key] > value.gt;
      if ("lt" in value) return row[key] < value.lt;
      if ("equals" in value) return value.mode === "insensitive" ? row[key]?.toLowerCase() === value.equals.toLowerCase() : JSON.stringify(row[key]) === JSON.stringify(value.equals);
    }
    return row[key] === value;
  });
  const admin = {
    findUnique: async ({ where }: any) => matches(fixture.account, where) ? structuredClone(fixture.account) : null,
    findFirst: async ({ where }: any) => matches(fixture.account, where) ? structuredClone(fixture.account) : null,
    updateMany: async ({ where, data }: any) => {
      if (!matches(fixture.account, where)) return { count: 0 };
      for (const [key, value] of Object.entries(data)) fixture.account[key] = value && typeof value === "object" && "increment" in value ? fixture.account[key] + Number(value.increment) : value;
      return { count: 1 };
    },
    update: async ({ data }: any) => Object.assign(fixture.account, data),
  };
  const challenges = {
    create: async ({ data }: any) => { fixture.challenges.set(data.id, data); return data; },
    findUnique: async ({ where }: any) => {
      const row = fixture.challenges.get(where.id);
      return row ? { ...row, admin: structuredClone(fixture.account) } : null;
    },
    deleteMany: async ({ where }: any) => {
      let count = 0;
      for (const [id, row] of fixture.challenges) if (matches(row, where)) { fixture.challenges.delete(id); count++; }
      return { count };
    },
  };
  const db: any = { admin, adminMfaChallenge: challenges, adminPushSubscription: { updateMany: vi.fn() }, adminRealtimeTicket: { deleteMany: vi.fn() } };
  db.$transaction = (run: (tx: any) => unknown) => run(db);
  return { prisma: db };
});
vi.mock("@/lib/email/resend", () => ({ sendTransactionalEmail: fixture.email }));
vi.mock("@/lib/admin-audit", () => ({ writeAdminAudit: fixture.audit }));
vi.mock("@/lib/ratelimit", () => ({ rateLimit: fixture.rate }));
vi.mock("@/lib/supabase-auth", () => ({ getSupabaseUser: vi.fn(), isSupabaseAuthTransitionEnabled: () => false }));

import { sendVerification } from "@/lib/admin-verification";
import { POST as confirm } from "@/app/api/auth/admin/confirm-email/route";
import { POST as login } from "@/app/api/auth/admin/login/route";
import { POST as mfa } from "@/app/api/auth/admin/mfa/route";
import { POST as logout } from "@/app/api/auth/admin/logout/route";
import { GET as me } from "@/app/api/admin/me/route";
import { encryptSecret, recoveryHash } from "@/lib/admin-mfa";
import { verifyAdminToken } from "@/lib/auth";

const origin = "https://kabijoux.com.br";
const password = "abcdefgh";
const email = "staff@example.invalid";
function request(path: string, body?: unknown, cookie = "") {
  return new NextRequest(`${origin}${path}`, { method: body === undefined ? "GET" : "POST", headers: { "content-type": "application/json", cookie }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
}
const sessionCookie = (response: NextResponse, name = "ka-admin-token") => `${name}=${response.cookies.get(name)?.value || ""}`;
async function invitation() {
  await sendVerification("staff", "INVITE");
  const mail = fixture.email.mock.calls.at(-1)![0];
  const link = new URL(mail.text.match(/https:\/\/\S+#token=\S+/)[0]);
  return { mail, link, token: new URLSearchParams(link.hash.slice(1)).get("token")! };
}
async function accept(token: string, value = password, confirmation = value) {
  return confirm(request("/api/auth/admin/confirm-email", { token, kind: "INVITE", newPassword: value, confirmPassword: confirmation }));
}
async function enter(rememberMe?: boolean) {
  return login(request("/api/auth/admin/login", { email, password, ...(rememberMe === undefined ? {} : { rememberMe }) }));
}

beforeEach(async () => {
  vi.clearAllMocks(); fixture.challenges.clear();
  fixture.account = { id: "staff", name: "Test employee", email, role: "EMPLOYEE", permissions: ["dashboard.view"], active: true, password: await bcrypt.hash("unusable-initial-secret", 4), sessionVersion: 1, mustChangePassword: true, emailVerificationRequired: true, emailVerifiedAt: null, mfaEnabledAt: null };
  fixture.email.mockResolvedValue({ ok: true, providerId: "mock-email-only" }); fixture.rate.mockResolvedValue(null);
});

describe("invitation email to employee session", () => {
  it.each([true, false, undefined])("creates an 8-letter password and logs in with rememberMe=%s", async rememberMe => {
    const { mail, token } = await invitation();
    expect(mail.to).toBe(email);
    expect(mail.text).toContain("Link de uso único, válido por 24 horas");
    expect(fixture.account.inviteTokenHash).not.toBe(token);
    expect((await enter(rememberMe)).status).toBe(401);
    expect((await accept(token, "1234567")).status).toBe(422);
    expect((await accept(token, password, "different")).status).toBe(422);
    expect((await accept(token)).status).toBe(200);
    expect(fixture.account.password).not.toBe(password);
    expect(await bcrypt.compare(password, fixture.account.password)).toBe(true);
    expect(fixture.account.inviteTokenHash).toBeNull();
    expect((await accept(token)).status).toBe(400);

    const response = await enter(rememberMe);
    expect(response.status).toBe(200);
    expect(response.cookies.get("ka-admin-token")?.maxAge).toBe(rememberMe ? 86400 : undefined);
    const claims = verifyAdminToken(response.cookies.get("ka-admin-token")!.value) as any;
    expect(claims.exp - claims.iat).toBe(86400);
    expect(claims.sessionVersion).toBe(2);
    for (let reopen = 0; reopen < 2; reopen++) {
      const current = await me(request("/api/admin/me", undefined, sessionCookie(response)));
      expect(current.status).toBe(200);
      expect((await current.json()).data).toMatchObject({ id: "staff", permissions: ["dashboard.view"], mustChangePassword: false });
    }
    const ended = await logout(request("/api/auth/admin/logout", {}, sessionCookie(response)));
    expect(ended.status).toBe(303);
    expect(ended.cookies.get("ka-admin-token")?.maxAge).toBe(0);
    expect((await me(request("/api/admin/me", undefined, sessionCookie(ended)))).status).toBe(401);
    expect(JSON.stringify(fixture.audit.mock.calls)).not.toContain(password);
  });

  it.each([true, false])("carries rememberMe=%s through the signed single-use MFA challenge", async rememberMe => {
    const { token } = await invitation(); expect((await accept(token)).status).toBe(200);
    vi.stubEnv("ADMIN_MFA_ENCRYPTION_KEY", Buffer.alloc(32, 18).toString("base64"));
    const recoveryCode = "12345678-abcdefab-12345678-abcdefab";
    Object.assign(fixture.account, { mfaEnabledAt: new Date(), mfaSecretEncrypted: encryptSecret("JBSWY3DPEHPK3PXP", "staff"), mfaLastCounter: -1, mfaRecoveryCodeHashes: [recoveryHash("staff", recoveryCode)] });
    const challenge = await enter(rememberMe);
    expect((await challenge.json()).data.mfaRequired).toBe(true);
    const cookie = sessionCookie(challenge, "ka-admin-mfa");
    expect((await me(request("/api/admin/me", undefined, cookie))).status).toBe(401);
    const proof = jwt.verify(challenge.cookies.get("ka-admin-mfa")!.value, process.env.JWT_SECRET! + "-admin-mfa") as any;
    expect(proof.rememberMe).toBe(rememberMe);
    const completed = await mfa(request("/api/auth/admin/mfa", { code: recoveryCode }, cookie));
    expect(completed.status).toBe(200);
    expect(completed.cookies.get("ka-admin-token")?.maxAge).toBe(rememberMe ? 86400 : undefined);
    expect((await me(request("/api/admin/me", undefined, sessionCookie(completed)))).status).toBe(200);
    expect((await mfa(request("/api/auth/admin/mfa", { code: recoveryCode }, cookie))).status).toBe(401);
  });
});

// Optional real-browser coverage. Reuse installed tools; no Next server/build,
// dependencies, production accounts, network email or generated bundles on disk.
describe.skipIf(!process.env.KA_QA_PLAYWRIGHT_PATH || !process.env.KA_QA_CHROMIUM_PATH)("employee invitation in Chromium", () => {
  it.each([true, false])("handles touch, credentials, reload, reopening and logout (rememberMe=%s)", async rememberMe => {
    const { createRequire } = await import("node:module");
    const { createServer } = await import("node:http");
    const { readFileSync, readdirSync } = await import("node:fs");
    const path = await import("node:path");
    const ts = await import("typescript");
    const require = createRequire(import.meta.url);
    const { chromium } = require(process.env.KA_QA_PLAYWRIGHT_PATH!);
    const root = process.cwd();
    const modules = ["app/admin/login/page.tsx", "components/admin/AdminEmailConfirmation.tsx", "components/admin/AdminPasswordInput.tsx", "lib/admin-password-policy.ts"];
    const code = modules.map(file => {
      const source = readFileSync(path.join(root, file), "utf8");
      const compiled = ts.transpileModule(source, { compilerOptions: { jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
      return `modules[${JSON.stringify("@/" + file.replace(/\.tsx?$/, ""))}] = function(module, exports, require) { ${compiled} };`;
    }).join("\n");
    const react = readFileSync(path.join(path.dirname(require.resolve("react")), "umd/react.production.min.js"), "utf8");
    const reactDom = readFileSync(path.join(path.dirname(require.resolve("react-dom")), "umd/react-dom.production.min.js"), "utf8");
    const bundle = `${react}\n${reactDom}\nconst modules = {}, cache = {};
      function require(id) {
        if (id === "react") return React;
        if (id === "next/link") return { __esModule: true, default: props => React.createElement("a", props) };
        if (cache[id]) return cache[id].exports;
        const module = { exports: {} }; cache[id] = module;
        modules[id](module, module.exports, require); return module.exports;
      }
      ${code}
      const component = require(location.pathname.endsWith("confirmar") ? "@/components/admin/AdminEmailConfirmation" : "@/app/admin/login/page").default;
      ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(component));`;
    // Existing verified app styles, reused without rebuilding Next/Tailwind.
    const cssDir = path.join(root, ".next/static/css");
    const css = readdirSync(cssDir).filter(name => name.endsWith(".css")).map(name => readFileSync(path.join(cssDir, name), "utf8")).join("\n").replace(/@import[^;]+;/g, "");
    let localOrigin = "";
    const server = createServer(async (incoming, outgoing) => {
      try {
        const pathname = new URL(incoming.url!, localOrigin).pathname;
        outgoing.setHeader("Cache-Control", "no-store");
        if (pathname === "/fixture.js" || pathname === "/fixture.css") {
          outgoing.setHeader("Content-Type", pathname.endsWith(".js") ? "text/javascript; charset=utf-8" : "text/css; charset=utf-8");
          outgoing.end(pathname.endsWith(".js") ? bundle : css); return;
        }
        if (pathname.startsWith("/api/")) {
          const chunks: Buffer[] = []; for await (const chunk of incoming) chunks.push(chunk);
          const body = Buffer.concat(chunks).toString();
          const headers = new Headers(); for (const [key, value] of Object.entries(incoming.headers)) if (value) headers.set(key, Array.isArray(value) ? value.join(", ") : value);
          const req = new NextRequest(localOrigin + pathname, { method: incoming.method, headers, ...(body ? { body } : {}) });
          const route = ({ "/api/auth/admin/confirm-email": confirm, "/api/auth/admin/login": login, "/api/auth/admin/logout": logout, "/api/admin/me": me } as Record<string, (req: NextRequest) => Promise<NextResponse>>)[pathname];
          const response = await route(req);
          outgoing.statusCode = response.status;
          response.headers.forEach((value, key) => { if (key !== "set-cookie") outgoing.setHeader(key, value); });
          outgoing.setHeader("Set-Cookie", response.headers.getSetCookie());
          outgoing.end(await response.text()); return;
        }
        if (pathname === "/admin/dashboard") {
          const session = await me(new NextRequest(localOrigin + "/api/admin/me", { headers: { cookie: incoming.headers.cookie || "" } }));
          if (session.status !== 200) { outgoing.writeHead(303, { location: "/admin/login" }); outgoing.end(); return; }
          outgoing.end('<!doctype html><html><body><h1>Painel de teste</h1><form action="/api/auth/admin/logout" method="POST"><button>Sair do painel</button></form></body></html>'); return;
        }
        outgoing.setHeader("Content-Type", "text/html; charset=utf-8");
        outgoing.end('<!doctype html><html lang="pt-BR"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/fixture.css"><body><div id="root"></div><script src="/fixture.js"></script></body></html>');
      } catch { outgoing.statusCode = 500; outgoing.end("Fixture failure"); }
    });
    await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
    localOrigin = `http://localhost:${(server.address() as import("node:net").AddressInfo).port}`;
    let browser: any;
    try {
      browser = await chromium.launch({ headless: true, executablePath: process.env.KA_QA_CHROMIUM_PATH });
      const context = await browser.newContext({ viewport: { width: rememberMe ? 1366 : 390, height: 844 }, hasTouch: !rememberMe });
      context.setDefaultTimeout(8000);
      let page = await context.newPage();
      const errors: string[] = []; context.on("page", (p: any) => p.on("pageerror", (error: Error) => errors.push(error.message)));
      page.on("pageerror", (error: Error) => errors.push(error.message));
      const { link } = await invitation();
      // Gmail/in-app browsers can reuse the document when only the fragment changes.
      // A superseded invitation must not survive opening the latest email's link.
      await page.goto(localOrigin + link.pathname + "#token=" + "z".repeat(43) + "&kind=INVITE");
      await page.getByLabel("Criar senha", { exact: true }).fill(password);
      await page.getByLabel("Repetir senha", { exact: true }).fill(password);
      await page.getByRole("button", { name: "Confirmar endereço", exact: true }).click();
      await page.getByRole("alert").filter({ hasText: "Link inválido" }).waitFor();
      await page.goto(localOrigin + link.pathname + link.hash);
      await page.waitForFunction(() => location.hash === "");
      const newPassword = page.getByLabel("Criar senha", { exact: true });
      await newPassword.waitFor();
      expect(await newPassword.inputValue()).toBe("");
      expect(await page.getByLabel("Repetir senha", { exact: true }).inputValue()).toBe("");
      expect(await page.getByRole("alert").count()).toBe(0);
      expect(await page.evaluate(() => location.hash)).toBe("");
      expect(await newPassword.getAttribute("autocomplete")).toBe("new-password");
      expect(await newPassword.getAttribute("minlength")).toBe("8");
      expect(await page.getByText("Use pelo menos 8 caracteres", { exact: true }).count()).toBe(1);
      await newPassword.fill(password);
      const show = page.getByRole("button", { name: "Mostrar senha", exact: true });
      if (rememberMe) { await show.focus(); await page.keyboard.press("Enter"); } else await show.tap();
      expect(await newPassword.getAttribute("type")).toBe("text");
      const hide = page.getByRole("button", { name: "Ocultar senha", exact: true });
      expect(await hide.getAttribute("aria-pressed")).toBe("true");
      const bounds = await hide.boundingBox(); expect(bounds.height).toBeGreaterThanOrEqual(44); expect(bounds.width).toBeGreaterThanOrEqual(44);
      await hide.click(); expect(await newPassword.getAttribute("type")).toBe("password");
      await page.getByLabel("Repetir senha", { exact: true }).fill("different");
      await page.getByRole("button", { name: "Mostrar confirmação de senha" }).click();
      expect(await page.getByLabel("Repetir senha", { exact: true }).getAttribute("type")).toBe("text");
      await page.getByRole("button", { name: "Ocultar confirmação de senha" }).click();
      await page.getByRole("button", { name: "Confirmar endereço", exact: true }).click();
      await page.getByRole("alert").filter({ hasText: "As senhas não coincidem." }).waitFor();
      await page.getByLabel("Repetir senha", { exact: true }).fill(password);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const confirmationResponse = page.waitForResponse((response: any) => response.url().endsWith("/api/auth/admin/confirm-email"));
      await page.getByRole("button", { name: "Confirmar endereço", exact: true }).click();
      const confirmed = await confirmationResponse;
      expect(await confirmed.json()).toEqual({ data: { confirmed: true } });
      await page.getByRole("status").waitFor();
      await page.getByRole("link", { name: "Acessar painel administrativo" }).click();
      const emailInput = page.getByLabel("E-mail", { exact: true });
      await emailInput.fill(email);
      expect(await emailInput.getAttribute("autocomplete")).toBe("username");
      const loginPassword = page.getByLabel("Senha", { exact: true });
      expect(await loginPassword.getAttribute("autocomplete")).toBe("current-password");
      await loginPassword.fill(password);
      await page.getByRole("button", { name: "Mostrar senha", exact: true }).click();
      expect(await loginPassword.getAttribute("type")).toBe("text");
      await page.getByRole("button", { name: "Ocultar senha", exact: true }).click();
      expect(await page.getByLabel("Manter conectado", { exact: true }).isChecked()).toBe(false);
      if (rememberMe) await page.getByLabel("Manter conectado", { exact: true }).check();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: path.join(root, "data", `admin-invitation-login-${rememberMe ? "desktop" : "mobile"}-proof.png`), fullPage: true });
      expect(await loginPassword.inputValue()).toBe(password);
      const loginResponse = page.waitForResponse((response: any) => response.url().endsWith("/api/auth/admin/login"));
      await page.getByRole("button", { name: "Entrar", exact: true }).click();
      const loggedIn = await loginResponse;
      expect(loggedIn.status()).toBe(200);
      await page.waitForURL("**/admin/dashboard");
      const cookie = (await context.cookies()).find((item: any) => item.name === "ka-admin-token");
      expect(cookie.httpOnly).toBe(true);
      expect(cookie.expires > 0).toBe(rememberMe);
      expect(verifyAdminToken(cookie.value).id).toBe("staff");
      expect(await page.evaluate(() => document.cookie)).not.toContain("ka-admin-token");
      const storage = await page.evaluate(() => ({ local: { ...localStorage }, session: { ...sessionStorage } }));
      expect(storage.local).toEqual({ "ka-admin-login-email": email }); expect(storage.session).toEqual({});
      await page.reload(); await page.getByRole("heading", { name: "Painel de teste" }).waitFor();
      const reopened = await context.newPage(); await page.close(); page = reopened;
      await page.goto(localOrigin + "/admin/dashboard"); await page.getByRole("heading", { name: "Painel de teste" }).waitFor();
      await page.getByRole("button", { name: "Sair do painel" }).click();
      await page.waitForURL("**/admin/login");
      await page.waitForFunction((expected: string) => (document.getElementById("admin-email") as HTMLInputElement)?.value === expected, email);
      expect(await page.getByLabel("Senha", { exact: true }).inputValue()).toBe("");
      expect((await context.cookies()).some((item: any) => item.name === "ka-admin-token" || item.name === "ka-admin-mfa")).toBe(false);
      await page.goto(localOrigin + "/admin/dashboard"); await page.waitForURL("**/admin/login");
      // Email memory is optional: blocked browser storage cannot prevent login.
      await page.addInitScript(() => { Storage.prototype.setItem = () => { throw Error("storage blocked"); }; Storage.prototype.getItem = () => { throw Error("storage blocked"); }; });
      await page.reload(); await page.getByLabel("E-mail", { exact: true }).fill(email); await page.getByLabel("Senha", { exact: true }).fill(password);
      await page.getByRole("button", { name: "Entrar", exact: true }).click(); await page.waitForURL("**/admin/dashboard");
      expect(errors).toEqual([]);
    } finally {
      if (browser) await browser.close();
      await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    }
  }, 60000);
});
