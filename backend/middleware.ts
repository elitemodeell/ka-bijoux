import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { ADMIN_ROUTE_PERMISSIONS } from "./lib/admin-permissions";

function decodeBase64Url(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  const decoded = atob(padded);
  return Uint8Array.from(decoded, (character) => character.charCodeAt(0));
}

async function validAdminToken(token: string) {
  const secret = process.env.JWT_SECRET;
  if (!secret) return false;

  const parts = token.split(".");
  if (parts.length !== 3) return false;

  try {
    const decoder = new TextDecoder();
    const header = JSON.parse(decoder.decode(decodeBase64Url(parts[0])));
    const payload = JSON.parse(decoder.decode(decodeBase64Url(parts[1])));
    if (header.alg !== "HS256" || header.typ !== "JWT") return false;
    if (!payload.exp || payload.exp * 1000 <= Date.now()) return false;
    if (typeof payload.id !== "string" || typeof payload.email !== "string" || typeof payload.role !== "string" || typeof payload.sessionVersion !== "number" || !Array.isArray(payload.permissions)) {
      return false;
    }

    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(`${secret}-admin`),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      decodeBase64Url(parts[2]),
      new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
    );
    return valid ? payload : false;
  } catch {
    return false;
  }
}

function redirectToLogin(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/admin/login", request.url));
  response.cookies.delete("ka-admin-token");
  return response;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin") && pathname !== "/admin/manifest.webmanifest" && !pathname.startsWith("/admin/login")) {
    const adminToken = request.cookies.get("ka-admin-token")?.value;

    const payload = adminToken ? await validAdminToken(adminToken) : false;
    if (!payload) return redirectToLogin(request);
    // Recheck the database session on EVERY page/RSC request, including direct URLs.
    // The API is not matched by this middleware; no circular internal request.
    let session;
    try {
      const check = await fetch(new URL("/api/admin/me", request.url), { headers: { cookie: `ka-admin-token=${adminToken}` }, cache: "no-store", signal: AbortSignal.timeout(8000) });
      if (check.status === 401 || check.status === 403) return redirectToLogin(request);
      if (!check.ok) return new NextResponse("Não foi possível verificar sua sessão. Tente novamente.", { status: 503 });
      session = (await check.json()).data;
    } catch { return new NextResponse("Não foi possível verificar sua sessão. Tente novamente.", { status: 503 }); }
    if (session?.mustChangePassword && pathname !== "/admin/minha-conta") return NextResponse.redirect(new URL("/admin/minha-conta", request.url));
    const required = pathname.startsWith("/admin/produtos/") ? "products.manage" : ADMIN_ROUTE_PERMISSIONS.find(([route]) => pathname === route || pathname.startsWith(`${route}/`))?.[1];
    if ((required && !session?.permissions?.includes(required)) || (required === "reports.view" && !session?.permissions?.includes("financial.view"))) return NextResponse.redirect(new URL("/admin/acesso-negado", request.url));
    const response = NextResponse.next();
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
