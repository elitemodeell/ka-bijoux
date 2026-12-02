import { NextRequest } from "next/server";
import { z } from "zod";
import { getCustomerFromRequest } from "@/lib/auth";
import { RATE_LIMITS, rateLimit } from "@/lib/ratelimit";
import { setStoreLike, storeLikeState } from "@/lib/store-likes";
import { apiError, apiSuccess } from "@/lib/utils";

export const dynamic = "force-dynamic";

const updateSchema = z.object({
  liked: z.boolean(),
  // Aceito temporariamente para compatibilidade com binários anteriores.
  // O identificador anônimo é ignorado e nunca autoriza uma mutação.
  visitorId: z.string().uuid().optional(),
}).strict();

export async function GET(req: NextRequest) {
  try {
    const customer = await getCustomerFromRequest(req);
    const limited = await rateLimit(req, RATE_LIMITS.storeLike, customer?.id);
    if (limited) return limited;
    const ipLimited = await rateLimit(req, RATE_LIMITS.storeLikeIp);
    if (ipLimited) return ipLimited;
    const state = await storeLikeState(customer?.id ?? null);
    const response = apiSuccess(state);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch {
    return apiError("Não foi possível carregar as curtidas da loja.", 503);
  }
}

export async function POST(req: NextRequest) {
  try {
    const customer = await getCustomerFromRequest(req);
    if (!customer) return apiError("Entre na sua conta para deixar seu amor pela KA.", 401);
    const input = updateSchema.parse(await req.json());
    const limited = await rateLimit(req, RATE_LIMITS.storeLike, customer.id);
    if (limited) return limited;
    const ipLimited = await rateLimit(req, RATE_LIMITS.storeLikeIp);
    if (ipLimited) return ipLimited;
    const state = await setStoreLike(customer.id, input.liked);
    const response = apiSuccess({ count: state.count, liked: state.liked });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    if (error instanceof z.ZodError) return apiError(error.issues[0].message, 422);
    return apiError("Não foi possível atualizar a curtida da loja.", 503);
  }
}
