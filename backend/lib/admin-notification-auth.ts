import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminPermission } from "@/lib/auth";
import { hasPermission } from "@/lib/admin-permissions";
import { NOTIFICATION_TYPES, notificationPermission } from "@/lib/admin-notification-types";

export async function notificationActor(req: NextRequest, manage = false) {
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    const origin = req.headers.get("origin");
    if (origin && origin !== new URL(req.url).origin) throw new Error("Acesso proibido");
    if (req.headers.get("sec-fetch-site") === "cross-site") throw new Error("Acesso proibido");
  }
  return requireAdminPermission(req, manage ? "notifications.manage" : "notifications.view");
}

export function visibleNotificationTypes(admin: { role: string; permissions: string[] }) {
  return NOTIFICATION_TYPES.filter(type => hasPermission(admin.role, admin.permissions, notificationPermission(type)));
}

export function notificationResponse(data: unknown, status = 200) {
  return NextResponse.json({ data }, { status, headers: { "Cache-Control": "private, no-store", "Vary": "Cookie, Authorization" } });
}

export function notificationError(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  const status = error instanceof z.ZodError ? 422 : message === "Acesso proibido" ? 403 : ["Sessão revogada", "Acesso não autorizado", "Admin não encontrado"].includes(message) ? 401 : 500;
  return NextResponse.json({ error: status === 422 ? "Confira os campos informados." : status === 401 ? "Sua sessão expirou. Entre novamente." : status === 403 ? "Acesso não autorizado para esta função." : "Não foi possível concluir. Tente novamente." }, { status, headers: { "Cache-Control": "private, no-store" } });
}
