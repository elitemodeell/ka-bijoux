import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminPermission } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/utils";

export async function GET(request: NextRequest) {
  try {
    await requireAdminPermission(request, "audit.view");
    const page = Math.max(1, Number(request.nextUrl.searchParams.get("page")) || 1);
    const pageSize = 30;
    const [items, total] = await Promise.all([
      prisma.adminAuditLog.findMany({ orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize, select: { id: true, actorEmail: true, action: true, resource: true, resourceId: true, metadata: true, createdAt: true } }),
      prisma.adminAuditLog.count(),
    ]);
    return apiSuccess({ items, page, pageSize, total, pages: Math.ceil(total / pageSize) });
  } catch (error) {
    return apiError(error instanceof Error && error.message === "Acesso proibido" ? "Acesso proibido." : "Não autorizado.", error instanceof Error && error.message === "Acesso proibido" ? 403 : 401);
  }
}
