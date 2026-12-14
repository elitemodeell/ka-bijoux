import { NextRequest } from "next/server";
import { requireCustomer } from "@/lib/auth";
import { privateResponse } from "@/lib/adult-access";
import { apiSuccess, apiError } from "@/lib/utils";
import { rateLimit, RATE_LIMITS } from "@/lib/ratelimit";
import { startAgeVerification } from "@/lib/age-verification/service";
import { providerReady } from "@/lib/age-verification/provider";
import { isSameOrigin } from "@/lib/age-verification/http";
import { z } from "zod";

export const dynamic = "force-dynamic";
export async function POST(req: NextRequest) {
  const nativeBearer = !req.headers.has("origin") && /^Bearer \S+$/i.test(req.headers.get("authorization") ?? "") && !req.headers.has("sec-fetch-site");
  if (!isSameOrigin(req) && !nativeBearer) return privateResponse(apiError("Origem inválida.", 403));
  try {
    const customer = await requireCustomer(req);
    if (!providerReady()) return privateResponse(apiError("A verificação de maioridade ainda não está disponível.", 503, "AGE_PROVIDER_UNAVAILABLE"));
    const limited = await rateLimit(req, RATE_LIMITS.auth);
    if (limited) return privateResponse(limited);
    if (Number(req.headers.get("content-length")) > 128) return privateResponse(apiError("Solicitação inválida.", 400));
    const raw = await req.text();
    if (Buffer.byteLength(raw) > 128) return privateResponse(apiError("Solicitação inválida.", 400));
    const parsed = z.object({ client: z.enum(["web", "ios"]).optional() }).strict().safeParse(raw ? JSON.parse(raw) : {});
    if (!parsed.success) return privateResponse(apiError("Solicitação inválida.", 400));
    return privateResponse(apiSuccess(await startAgeVerification(customer.id, parsed.data.client ?? "web"), 201));
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "Não autorizado") return privateResponse(apiError("Entre na sua conta.", 401));
    if (message === "AGE_ATTEMPT_LIMIT") return privateResponse(apiError("Limite de tentativas atingido. Tente mais tarde.", 429));
    if (message === "AGE_START_IN_PROGRESS") return privateResponse(apiError("Verificação em andamento. Tente novamente em instantes.", 409));
    if (message === "AGE_REVIEW_REQUIRED") return privateResponse(apiError("Esta verificação exige revisão pelo atendimento.", 403));
    return privateResponse(apiError("Não foi possível iniciar a verificação.", 503));
  }
}
