import { randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { after, type NextRequest } from "next/server";
import { sendVerification, teamSelect } from "@/lib/admin-verification";
import { checkAdminPasswordOrigin } from "@/lib/admin-password";
import { rateLimit } from "@/lib/ratelimit";
export const maxDuration = 60;
import { prisma } from "@/lib/prisma";
import { requireAdminPermission } from "@/lib/auth";
import { ADMIN_PERMISSIONS, defaultPermissions } from "@/lib/admin-permissions";
import { writeAdminAudit } from "@/lib/admin-audit";
import { apiError, apiSuccess } from "@/lib/utils";

const createSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email(),
  role: z.enum(["MANAGER", "EMPLOYEE"]),
  permissions: z.array(z.enum(ADMIN_PERMISSIONS)).max(ADMIN_PERMISSIONS.length).default([]),
}).strict();

export async function GET(request: NextRequest) {
  try {
    await requireAdminPermission(request, "team.manage");
    const members = await prisma.admin.findMany({
      orderBy: [{ active: "desc" }, { name: "asc" }],
      select: teamSelect,
    });
    return apiSuccess({ members, availablePermissions: ADMIN_PERMISSIONS.filter(permission => !["team.manage", "notifications.manage"].includes(permission)), defaults: { EMPLOYEE: defaultPermissions("EMPLOYEE"), MANAGER: defaultPermissions("MANAGER") } });
  } catch (error) {
    return apiError(error instanceof Error && error.message === "Acesso proibido" ? "Acesso proibido." : "Não autorizado.", error instanceof Error && error.message === "Acesso proibido" ? 403 : 401);
  }
}
export async function POST(request: NextRequest) {
  try {
    const actor = await requireAdminPermission(request, "team.manage");
    checkAdminPasswordOrigin(request);
    const limited = await rateLimit(request, { limit: 20, windowMs: 60 * 60_000, keyPrefix: "admin-team-create", failClosed: true }, actor.id);
    if (limited) return limited;
    const input = createSchema.parse(await request.json());
    const temporaryPassword = randomBytes(48).toString("base64url"); // Never disclosed or usable before verification.
    const member = await prisma.admin.create({ data: {
      ...input, password: await bcrypt.hash(temporaryPassword, 12), invitedAt: new Date(), sessionVersion: 1, mustChangePassword: true,
    }, select: teamSelect });
    await writeAdminAudit(request, actor, "team.member_created", "admin", member.id, { role: member.role, permissions: member.permissions });
    after(() => sendVerification(member.id, "INVITE"));
    return apiSuccess({ member, warning: "Convite enviado por e-mail. O funcionário confirma o endereço e cria sua própria senha." }, 201);
  } catch (error) {
    if (error instanceof z.ZodError) return apiError(error.issues[0].message, 422);
    if (typeof error === "object" && error && "code" in error && error.code === "P2002") return apiError("Já existe uma conta com este e-mail.", 409);
    return apiError(error instanceof Error && error.message === "Acesso proibido" ? "Acesso proibido." : "Não autorizado.", error instanceof Error && error.message === "Acesso proibido" ? 403 : 401);
  }
}
