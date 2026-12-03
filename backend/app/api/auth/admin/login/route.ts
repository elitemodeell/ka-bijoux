export const dynamic = 'force-dynamic';
import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/utils";
import { emailAccessAllowed } from "@/lib/admin-verification";
import { createMfaChallenge, adminLoginResponse } from "@/lib/admin-mfa";
import { checkAdminPasswordOrigin, passwordError } from "@/lib/admin-password";
import { rateLimit } from "@/lib/ratelimit";

const schema = z.object({
  email: z.string().trim().toLowerCase().email("Informe um e-mail válido."),
  password: z.string().min(1, "Informe sua senha.").max(200),
  rememberMe: z.boolean().default(false),
}).strict();
// Public dummy bcrypt value equalizes unknown/inactive mailbox comparisons.
const DUMMY_PASSWORD_HASH = "$2a$12$e.jetEWO6vzM6ke19ri8/..RhrzvJv84ADuHHiIWAknS5mh0O5E4q";

export async function POST(req: NextRequest) {
  try {
    checkAdminPasswordOrigin(req);
    const body = await req.json();
    const { email, password, rememberMe } = schema.parse(body);
    for (const [keyPrefix, identifier, limit] of [["admin-login-ip", undefined, 30], ["admin-login-email", email, 10]] as const) {
      const limited = await rateLimit(req, { limit, windowMs: 15 * 60_000, keyPrefix, failClosed: true }, identifier);
      if (limited) return limited;
    }

    const admin = await prisma.admin.findFirst({
      where: { email: { equals: email, mode: "insensitive" }, active: true },
    });
    const valid = await bcrypt.compare(password, admin?.password || DUMMY_PASSWORD_HASH);
    if (!admin || !valid || !emailAccessAllowed(admin)) return apiError("Credenciais inválidas.", 401);

    if (admin.mfaEnabledAt) return createMfaChallenge(admin, rememberMe);
    await prisma.admin.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });

    return adminLoginResponse(admin, false, rememberMe);
  } catch (e) {
    if (e instanceof z.ZodError) return apiError(e.issues[0].message, 422);
    return passwordError(e);
  }
}
