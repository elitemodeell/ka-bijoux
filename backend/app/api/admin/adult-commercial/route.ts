import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminPermission } from "@/lib/auth";
import { privateResponse } from "@/lib/adult-access";
import { isSameOrigin } from "@/lib/age-verification/http";
import { apiError, apiSuccess } from "@/lib/utils";
import { blingOAuthConfigured } from "@/lib/bling-oauth";
import { adultReviewInclude, adultReviewWhere, adultVisualReviewNotes, categoryReviewFingerprint, CommercialReviewError, decideAdultReview, privateReviewMedia, productReviewFingerprint, stockProofs, technicalBlockers } from "@/lib/adult-commercial";
export const dynamic = "force-dynamic";
const schema = z.object({ entity: z.enum(["PRODUCT", "CATEGORY"]), action: z.enum(["APPROVE", "BLOCK", "REVIEW_REQUIRED"]), items: z.array(z.object({ id: z.string().min(1).max(150), fingerprint: z.string().regex(/^[a-f0-9]{64}$/) }).strict()).min(1).max(22), notes: z.string().trim().min(20).max(2000), reviewedImages: z.boolean(), reviewedDescription: z.boolean(), acknowledgeBlocked: z.boolean().optional() }).strict();
export async function GET(req: NextRequest) {
  try {
    await requireAdminPermission(req, "products.manage");
    const products = await prisma.product.findMany({ where: adultReviewWhere, include: adultReviewInclude, orderBy: [{ name: "asc" }, { id: "asc" }], take: 500 });
    const ids = products.map(p => p.id), proofs = await stockProofs(ids), media = await privateReviewMedia(products);
    const categories = await prisma.category.findMany({ where: { OR: [{ slug: "sex-shop" }, { slug: { startsWith: "sex-shop-" } }] }, orderBy: [{ order: "asc" }, { name: "asc" }] });
    const fulfilment=await prisma.storeSettings.findFirst({select:{storePickupEnabled:true,mototaxiEnabled:true}});
    const localFulfilment=Boolean(fulfilment?.storePickupEnabled||fulfilment?.mototaxiEnabled);
    return privateResponse(apiSuccess({ products: products.map(p => {
      const proof = proofs.get(p.id), images = media.get(p.id), reasons = [...technicalBlockers(p, proof, images?.ready === true,localFulfilment), ...adultVisualReviewNotes(p.sku,images?.ready===true)];
      const group = p.policyReviewStatus === "BLOCKED" || p.stock <= 0 || proof?.stock === 0 ? "C" : reasons.length ? "B" : "A";
      const price = Number(p.price), promo = Number(p.promotionalPrice);
      return { id: p.id, active: p.active, publicationStatus: p.publicationStatus, sku: p.sku, blingId: p.blingId, name: p.name, description: p.description, category: p.category.name, subcategory: p.subcategory?.name, categoryId: p.categoryId, subcategoryId: p.subcategoryId, price, pixPrice: promo > 0 && promo < price ? promo : price, stock: p.stock, erpStock: proof?.stock ?? null, erpObservedAt: proof?.observedAt ?? null, images: images?.images ?? [], privateMediaReady: images?.ready ?? false, status: p.policyReviewStatus, reviewedAt: p.policyReviewedAt, group, technicalBlockers: reasons, fingerprint: productReviewFingerprint(p) };
    }), categories: categories.map(c => ({ id: c.id, name: c.name, slug: c.slug, parentId: c.parentId, active: c.active, status: c.policyReviewStatus, activeProducts: products.filter(p => p.active && (p.categoryId === c.id || p.subcategoryId === c.id)).length, reviewProducts: products.filter(p => p.categoryId === c.id || p.subcategoryId === c.id).length, approvedProducts: products.filter(p => p.active && (p.categoryId === c.id || p.subcategoryId === c.id) && p.policyReviewStatus === "APPROVED").length, fingerprint: categoryReviewFingerprint(c) })), stockRefreshConfigured: !!process.env.BLING_ACCESS_TOKEN || blingOAuthConfigured(), catalogueReleased: process.env.ADULT_CATALOG_ENABLED === "true" && process.env.ADULT_MEDIA_PRIVATE_READY === "true", pixNote: "Sem desconto adicional por meio de pagamento no checkout atual. Cupom não presumido." }));
  } catch { return privateResponse(apiError("Não foi possível abrir a revisão. Entre com um administrador autorizado.", 403)); }
}
export async function POST(req: NextRequest) {
  if (!req.headers.has("authorization") && !isSameOrigin(req)) return privateResponse(apiError("Origem inválida.", 403));
  try {
    const actor = await requireAdminPermission(req, "products.manage"), input = schema.parse(await req.json());
    if (input.entity === "CATEGORY") await requireAdminPermission(req, "catalog.manage");
    return privateResponse(apiSuccess(await decideAdultReview(input, actor)));
  } catch (error) {
    if (error instanceof z.ZodError) return privateResponse(apiError("Revise a seleção, a justificativa e as confirmações.", 422));
    if (error instanceof CommercialReviewError) return privateResponse(apiError(error.message, error.status));
    return privateResponse(apiError("Não foi possível registrar a decisão. Verifique seu acesso e atualize a revisão.", 403));
  }
}
