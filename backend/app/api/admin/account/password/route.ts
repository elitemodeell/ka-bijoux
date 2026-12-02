import type { NextRequest } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rateLimit, RATE_LIMITS } from "@/lib/ratelimit";
import { writeAdminAudit } from "@/lib/admin-audit";
import { AdminPasswordError, checkAdminPasswordOrigin, newPasswordFields, passwordsMatch, passwordResponse, passwordError, replaceAdminPassword } from "@/lib/admin-password";

const schema = z.object({ currentPassword: z.string().min(1).max(256), ...newPasswordFields }).strict().refine(passwordsMatch, "As senhas não coincidem.");
export async function POST(request: NextRequest) {
  try {
    checkAdminPasswordOrigin(request);
    const actor = await requireAdmin(request);
    const limited = await rateLimit(request, { ...RATE_LIMITS.passwordResetAccount, keyPrefix: "admin-password-change" }, actor.id);
    if (limited) return limited;
    const input = schema.parse(await request.json());
    const account = await prisma.admin.findUnique({ where: { id: actor.id }, select: { id: true, password: true, sessionVersion: true } });
    if (!account || account.sessionVersion !== actor.sessionVersion) throw new AdminPasswordError("Entre novamente para continuar.", 401);
    if (!await bcrypt.compare(input.currentPassword, account.password)) throw new AdminPasswordError("A senha atual está incorreta.", 422);
    await replaceAdminPassword(account, input.newPassword);
    await writeAdminAudit(request, actor, "admin.password_changed", "admin", actor.id);
    const response = passwordResponse({ message: "Senha alterada. Entre novamente com a nova senha." });
    response.cookies.set("ka-admin-token", "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
    return response;
  } catch (error) { return passwordError(error); }
}
