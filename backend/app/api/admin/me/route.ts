import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { effectivePermissions } from "@/lib/admin-permissions";
import { apiError, apiSuccess } from "@/lib/utils";

export async function GET(request: NextRequest) {
  try {
    const admin = await requireAdmin(request);
    const response = apiSuccess({ id: admin.id, name: admin.name, email: admin.email, role: admin.role, permissions: effectivePermissions(admin.role, admin.permissions) });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch {
    return apiError("Não autorizado.", 401);
  }
}
