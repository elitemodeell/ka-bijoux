import { NextRequest } from "next/server";
import { z } from "zod";
import { completeMfaChallenge, adminLoginResponse } from "@/lib/admin-mfa";
import { checkAdminPasswordOrigin, passwordError } from "@/lib/admin-password";
import { rateLimit } from "@/lib/ratelimit";
import { tokenHash } from "@/lib/admin-verification";
import { writeAdminAudit } from "@/lib/admin-audit";
export async function POST(request: NextRequest) {
  try {
    checkAdminPasswordOrigin(request);
    const token = request.cookies.get("ka-admin-mfa")?.value || "";
    for (const [keyPrefix, identifier] of [["admin-mfa-ip", undefined], ["admin-mfa-challenge", tokenHash(token)]] as const) {
      const limited = await rateLimit(request, { limit: 5, windowMs: 5 * 60_000, keyPrefix, failClosed: true }, identifier);
      if (limited) return limited;
    }
    const { code } = z.object({ code: z.string().trim().min(6).max(36) }).strict().parse(await request.json());
    const { admin: a, rememberMe } = await completeMfaChallenge(token, code);
    await writeAdminAudit(request, a, "admin.mfa_login", "admin", a.id);
    return adminLoginResponse(a, true, rememberMe);
  } catch (error) { return passwordError(error); }
}
