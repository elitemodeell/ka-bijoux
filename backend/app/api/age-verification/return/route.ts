import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
// Navigation only: callback parameters never become evidence or authorization.
// The application must reauthenticate and query its own backend for the result.
export async function GET() {
  return new NextResponse(null, { status: 302, headers: {
    Location: "com.kabijoux.app://acesso-18", "Cache-Control": "no-store, private",
    "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff",
  } });
}
