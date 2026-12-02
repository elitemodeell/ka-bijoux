import { createHash } from "node:crypto";
/** Call only on a final backend integration failure, never from a consumer payload. */
export async function reportBlingFailure(operationId: string) {
  if (process.env.ADMIN_NOTIFICATIONS_DELIVERY_ENABLED !== "true") return;
  try {
    const { prisma } = await import("@/lib/prisma");
    const bucket = Math.floor(Date.now() / 300_000);
    const key = `bling-failed:${bucket}:${createHash("sha256").update(operationId).digest("hex")}`;
    const summary = JSON.stringify({ label: "Falha na sincronização com o Bling. Verifique o histórico da integração.", occurredAt: new Date().toISOString() });
    await prisma.$executeRaw`SELECT ka_admin_private.ka_admin_emit(${key},'BLING_FAILED',NULL,NULL,${summary}::jsonb)`;
  } catch { console.error("admin_bling_failure_capture_failed"); }
}
