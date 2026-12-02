import { createHash } from "crypto";
import type { NextRequest } from "next/server";
import { prisma } from "./prisma";
import type { Prisma } from "@prisma/client";

type Actor = { id: string; email: string };

export async function writeAdminAudit(request: NextRequest | null, actor: Actor | null, action: string, resource: string, resourceId?: string, metadata?: Record<string, unknown>) {
  const forwarded = request?.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ipHash = forwarded ? createHash("sha256").update(`${process.env.JWT_SECRET ?? ""}:${forwarded}`).digest("hex") : null;
  try {
    await prisma.adminAuditLog.create({ data: {
      actorId: actor?.id ?? null, actorEmail: actor?.email ?? null, action, resource,
      resourceId: resourceId ?? null, metadata: metadata as Prisma.InputJsonValue | undefined, ipHash,
      userAgent: request?.headers.get("user-agent")?.slice(0, 300) ?? null,
    }});
  } catch (error) {
    console.error("Falha ao registrar auditoria administrativa", error);
  }
}
