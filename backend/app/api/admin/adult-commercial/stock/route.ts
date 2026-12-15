import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminPermission } from "@/lib/auth";
import { privateResponse } from "@/lib/adult-access";
import { isSameOrigin } from "@/lib/age-verification/http";
import { apiError, apiSuccess } from "@/lib/utils";
import { adultReviewWhere, CommercialReviewError, reconcileAdultStock } from "@/lib/adult-commercial";
import { readAdultBlingStock } from "@/lib/adult-bling-stock";
export const dynamic = "force-dynamic";
const schema = z.object({ ids: z.array(z.string().min(1).max(150)).min(1).max(22) }).strict();
export async function POST(req: NextRequest) {
  if (!req.headers.has("authorization") && !isSameOrigin(req)) return privateResponse(apiError("Origem inválida.", 403));
  let actor;
  try { actor = await requireAdminPermission(req, "products.manage"); await requireAdminPermission(req, "inventory.adjust"); }
  catch { return privateResponse(apiError("Entre com um administrador autorizado.", 403)); }
  try {
    const { ids } = schema.parse(await req.json());
    if (new Set(ids).size !== ids.length) return privateResponse(apiError("Seleção duplicada.", 422));
    const products = await prisma.product.findMany({ where: { AND: [adultReviewWhere, { id: { in: ids } }] }, select: { sku: true, blingId: true } });
    if (products.length !== ids.length) return privateResponse(apiError("Seleção inválida.", 404));
    const proof = await readAdultBlingStock(products);
    return privateResponse(apiSuccess({ results: await reconcileAdultStock(proof, actor), approvalsChanged: false, pricesChanged: false }));
  } catch (error) {
    if (error instanceof z.ZodError) return privateResponse(apiError("Seleção de estoque inválida.", 422));
    if (error instanceof CommercialReviewError) return privateResponse(apiError(error.message, error.status));
    return privateResponse(apiError("Não foi possível conciliar o estoque. Nenhuma aprovação foi alterada.", 503));
  }
}
