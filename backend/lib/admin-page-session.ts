import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { redirect } from "next/navigation";
import { requireAdminPermission } from "@/lib/auth";
import type { AdminPermission } from "@/lib/admin-permissions";
export async function adminPageSession(permission: AdminPermission) {
  const token = (await cookies()).get("ka-admin-token")?.value;
  const request = new NextRequest("https://kabijoux.com.br/api/admin/me", { headers: { cookie: `ka-admin-token=${token ?? ""}` } });
  try { return await requireAdminPermission(request, permission); }
  catch { redirect("/admin/login"); }
}
