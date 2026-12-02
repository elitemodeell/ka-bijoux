import { z } from "zod";
import { after, type NextRequest } from "next/server";
import { clearInvite, sendVerification, teamSelect } from "@/lib/admin-verification";
import { checkAdminPasswordOrigin, clearAdminRecovery, sendAdminPasswordRecovery } from "@/lib/admin-password";
import { rateLimit } from "@/lib/ratelimit";
export const maxDuration = 60;
import { prisma } from "@/lib/prisma";
import { requireAdminPermission } from "@/lib/auth";
import { ADMIN_PERMISSIONS } from "@/lib/admin-permissions";
import { writeAdminAudit } from "@/lib/admin-audit";
import { apiError, apiSuccess } from "@/lib/utils";

const updateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(), role: z.enum(["MANAGER", "EMPLOYEE"]).optional(),
  permissions: z.array(z.enum(ADMIN_PERMISSIONS)).max(ADMIN_PERMISSIONS.length).optional(), active: z.boolean().optional(),
  resetPassword: z.boolean().optional(), revokeSessions: z.boolean().optional(),
  email: z.string().trim().toLowerCase().email().max(254).optional(), resendInvite: z.boolean().optional(), revokeInvite: z.boolean().optional(),
}).strict();

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requireAdminPermission(request, "team.manage");
    checkAdminPasswordOrigin(request);
    const { id } = await context.params;
    if (id === actor.id) return apiError("Sua própria conta não pode ser alterada por esta tela.", 409);
    const current = await prisma.admin.findUnique({ where: { id }, select: teamSelect });
    if (!current) return apiError("Funcionário não encontrado.", 404);
    if (current.role === "SUPER_ADMIN" || current.role === "ADMIN") return apiError("A conta proprietária está protegida.", 403);
    const input = updateSchema.parse(await request.json());
    if (input.resendInvite || input.resetPassword || input.email) {
      const limited = await rateLimit(request, { limit: 3, windowMs: 60 * 60_000, keyPrefix: "admin-invite-resend", failClosed: true }, `${actor.id}:${id}`);
      if (limited) return limited;
    }
    const emailChanged = Boolean(input.email && input.email !== current.email.toLowerCase());
    const member = await prisma.admin.update({ where: { id }, data: {
      name: input.name, email: input.email, role: input.role, permissions: input.permissions, active: input.active,
      ...(emailChanged ? { emailVerifiedAt: null, emailVerificationRequired: true, ...clearAdminRecovery } : {}),
      ...((emailChanged || input.revokeInvite || input.active === false) ? clearInvite : {}),
      ...((emailChanged || input.revokeInvite || input.revokeSessions || input.active === false || input.role || input.permissions) ? { sessionVersion: { increment: 1 } } : {}),
    }, select: teamSelect });
    await writeAdminAudit(request, actor, "team.member_updated", "admin", id, { before: current, after: member, passwordReset: Boolean(input.resetPassword), inviteRevoked: Boolean(input.revokeInvite) });
    if (member.active && !input.revokeInvite && (emailChanged || input.resendInvite || input.resetPassword)) after(() => member.emailVerifiedAt ? sendAdminPasswordRecovery(member.email) : sendVerification(id, "INVITE"));
    return apiSuccess({ member, warning: "Alteração salva. Quando solicitado, o link será enviado exclusivamente ao e-mail cadastrado." });
  } catch (error) {
    if (error instanceof z.ZodError) return apiError(error.issues[0].message, 422);
    return apiError(error instanceof Error && error.message === "Acesso proibido" ? "Acesso proibido." : "Não autorizado.", error instanceof Error && error.message === "Acesso proibido" ? 403 : 401);
  }
}
