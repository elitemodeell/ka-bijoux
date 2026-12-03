import { NextRequest, NextResponse } from "next/server";
import { checkAdminPasswordOrigin, passwordError } from "@/lib/admin-password";

// POST /api/auth/admin/logout
export async function POST(request: NextRequest) {
  try { checkAdminPasswordOrigin(request); } catch (error) { return passwordError(error); }
  const response = NextResponse.redirect(
    new URL("/admin/login", request.url), 303
  );
  response.headers.set("Cache-Control", "private, no-store");

  response.cookies.set("ka-admin-token", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });
  response.cookies.set("ka-admin-mfa", "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });

  return response;
}
