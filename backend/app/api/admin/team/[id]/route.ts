import { randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminPermission } from "@/lib/auth";
import { ADMIN_PERMISSIONS } from "@/lib/admin-permissions";
import { writeAdminAudit } from "@/lib/admin-audit";
import { apiError, apiSuccess } from "@/lib/utils";

const updateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(), role: z.enum(["MANAGER", "EMPLOYEE"]).optional(),
  permissions: z.array(z.enum(ADMIN_PERMISSIONS)).max(ADMIN_PERMISSIONS.length).optional(), active: z.boolean().optional(),
  resetPassword: z.boolean().optional(), revokeSessions: z.boolean().optional(),
}).strict();

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requireAdminPermission(request, "team.manage");
    const { id } = await context.params;
    if (id === actor.id) return apiError("Sua própria conta não pode ser alterada por esta tela.", 409);
    const current = await prisma.admin.findUnique({ where: { id }, select: { id: true, role: true, active: true, permissions: true } });
    if (!current) return apiError("Funcionário não encontrado.", 404);
    if (current.role === "SUPER_ADMIN" || current.role === "ADMIN") return apiError("A conta proprietária está protegida.", 403);
    const input = updateSchema.parse(await request.json());
    const temporaryPassword = input.resetPassword ? `Ka!${randomBytes(9).toString("base64url")}9a` : undefined;
    const member = await prisma.admin.update({ where: { id }, data: {
      name: input.name, role: input.role, permissions: input.permissions, active: input.active,
      ...(temporaryPassword ? { password: await bcrypt.hash(temporaryPassword, 12), mustChangePassword: true, passwordResetTokenHash: null, passwordResetExpiresAt: null, passwordResetSessionVersion: null } : {}),
      ...((input.revokeSessions || input.resetPassword || input.active === false || input.role || input.permissions) ? { sessionVersion: { increment: 1 } } : {}),
    }, select: { id: true, name: true, email: true, role: true, permissions: true, active: true, lastLoginAt: true } });
    await writeAdminAudit(request, actor, "team.member_updated", "admin", id, { before: current, after: member, passwordReset: Boolean(temporaryPassword) });
    return apiSuccess({ member, ...(temporaryPassword ? { temporaryPassword } : {}) });
  } catch (error) {
    if (error instanceof z.ZodError) return apiError(error.issues[0].message, 422);
    return apiError(error instanceof Error && error.message === "Acesso proibido" ? "Acesso proibido." : "Não autorizado.", error instanceof Error && error.message === "Acesso proibido" ? 403 : 401);
  }
}
