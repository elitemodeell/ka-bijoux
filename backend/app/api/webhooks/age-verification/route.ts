import { NextRequest } from "next/server";
import { privateResponse } from "@/lib/adult-access";
import { apiSuccess, apiError } from "@/lib/utils";
import { validateProviderEvent, providerReady } from "@/lib/age-verification/provider";
import { applyAgeEvent } from "@/lib/age-verification/service";
import { diditConfigured, retrieveDiditDecision, validateDiditWebhook } from "@/lib/age-verification/didit";
import { applyDiditDecision } from "@/lib/age-verification/didit-service";

export const dynamic = "force-dynamic";
export async function POST(req: NextRequest) {
  if (!providerReady()) return privateResponse(apiError("Serviço indisponível.", 503));
  const maximum = diditConfigured() ? 524288 : 8192;
  if (Number(req.headers.get("content-length")) > maximum) return privateResponse(apiError("Evento inválido.", 413));
  const reader = req.body?.getReader();
  if (!reader) return privateResponse(apiError("Evento inválido.", 400));
  const chunks: Uint8Array[] = []; let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maximum) { await reader.cancel(); return privateResponse(apiError("Evento inválido.", 413)); }
    chunks.push(value);
  }
  if (diditConfigured()) {
    let envelope;
    try { envelope = validateDiditWebhook(Buffer.concat(chunks), req.headers); }
    catch { console.warn("AGE_WEBHOOK_REJECTED", { provider: "didit" }); return privateResponse(apiError("Evento inválido.", 401)); }
    try {
      const decision = await retrieveDiditDecision(envelope.sessionId);
      if (decision.attemptId !== envelope.attemptId || decision.nonce !== envelope.nonce) throw Error("DIDIT_BINDING_INVALID");
      // Reconciliation just fetched the current authoritative decision. Delivery
      // timestamps have second precision and may precede a recent app poll;
      // they must not suppress a fresh revocation in the same second.
      return privateResponse(apiSuccess(await applyDiditDecision(decision)));
    } catch { console.warn("AGE_WEBHOOK_RETRY", { provider: "didit" }); return privateResponse(apiError("Evento não aplicado. Reenvie com assinatura atualizada.", 503)); }
  }
  let event;
  try { event = validateProviderEvent(Buffer.concat(chunks).toString("utf8"), req.headers.get("x-age-timestamp"), req.headers.get("x-age-signature")); }
  catch { return privateResponse(apiError("Evento inválido.", 401)); }
  try { return privateResponse(apiSuccess(await applyAgeEvent(event))); }
  catch { return privateResponse(apiError("Evento não aplicado. Reenvie com assinatura atualizada.", 503)); }
}
