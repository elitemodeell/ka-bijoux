import type { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { rateLimit, RATE_LIMITS } from "@/lib/ratelimit";
import { writeAdminAudit } from "@/lib/admin-audit";
import { AdminPasswordError, checkAdminPasswordOrigin, hashAdminResetToken, newPasswordFields, passwordsMatch, passwordResponse, passwordError, replaceAdminPassword } from "@/lib/admin-password";

const schema = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{43}$/, "Link inválido ou expirado. Solicite outro."), ...newPasswordFields }).strict().refine(passwordsMatch, "As senhas não coincidem.");
export async function POST(request: NextRequest) {
  try {
    checkAdminPasswordOrigin(request);
    const limited = await rateLimit(request, { ...RATE_LIMITS.passwordResetIp, keyPrefix: "admin-reset-ip" });
    if (limited) return limited;
    const input = schema.parse(await request.json());
    const tokenHash = hashAdminResetToken(input.token);
    const account = await prisma.admin.findUnique({ where: { passwordResetTokenHash: tokenHash }, select: { id: true, password: true, active: true, sessionVersion: true, passwordResetExpiresAt: true, passwordResetSessionVersion: true } });
    if (!account?.active || !account.passwordResetExpiresAt || account.passwordResetExpiresAt <= new Date() || account.passwordResetSessionVersion !== account.sessionVersion) throw new AdminPasswordError("Link inválido ou expirado. Solicite outro.", 400);
    await replaceAdminPassword(account, input.newPassword, tokenHash);
    await writeAdminAudit(request, null, "admin.password_recovered", "admin", account.id);
    const response = passwordResponse({ message: "Senha redefinida. Entre novamente com a nova senha." });
    response.cookies.set("ka-admin-token", "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
    return response;
  } catch (error) { return passwordError(error); }
}
