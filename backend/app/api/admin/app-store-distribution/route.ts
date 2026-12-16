import { isSameOrigin } from "@/lib/age-verification/http";
import { NextRequest } from "next/server";
import { DistributionChannel, PlayStoreStatus, ContentClassification, PolicyReviewStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminPermission } from "@/lib/auth";
import { isRestrictedProduct } from "@/lib/adult-policy";
import { privateResponse } from "@/lib/adult-access";
import { apiError, apiSuccess } from "@/lib/utils";
import { adultReviewInclude, privateReviewMedia, productReviewFingerprint, categoryReviewFingerprint } from "@/lib/adult-commercial";

const schema = z.object({
  channel: z.enum(["APP_STORE", "GOOGLE_PLAY"]).default("APP_STORE"),
  acknowledgeBlocked: z.boolean().default(false),
  entity: z.enum(["PRODUCT", "CATEGORY"]), id: z.string().min(1),
  action: z.enum(["APPROVE", "BLOCK", "REVIEW_REQUIRED"]),
  classification: z.enum(["GENERAL", "LINGERIE_NEUTRAL", "ADULT_PRODUCT"]),
  adultReview: z.object({
    fingerprint: z.string().regex(/^[a-f0-9]{64}$/),
    nonExplicitPurpose: z.literal(true), reviewedPackaging: z.literal(true),
    // Supporting references when applicable, not universal Apple prerequisites.
    manufacturerEvidence: z.string().trim().max(2000).optional(),
    regulatoryEvidence: z.string().trim().max(2000).optional(),
    imageRightsEvidence: z.string().trim().min(20).max(2000),
  }).strict().optional(),
  reviewedImages: z.literal(true), reviewedDescription: z.literal(true), notes: z.string().trim().min(20).max(2000),
}).strict();

export async function PATCH(req: NextRequest) {
  if (!req.headers.has("authorization") && !isSameOrigin(req)) return privateResponse(apiError("Origem inválida.", 403));
  try {
    const admin = await requireAdminPermission(req, "products.manage");
    const input = schema.parse(await req.json());
    if (input.entity === "CATEGORY") await requireAdminPermission(req, "catalog.manage");
    const result = await prisma.$transaction(async tx => {
      const record = input.entity === "PRODUCT"
        ? await tx.product.findUnique({ where: { id: input.id }, include: adultReviewInclude })
        : await tx.category.findUnique({ where: { id: input.id } });
      if (!record) throw new Error("NOT_FOUND");
      const approved = input.action === "APPROVE";
      const restricted = isRestrictedProduct(record) || ("slug" in record && record.slug.startsWith("sex-shop"));
      if (approved && (restricted || input.classification === "ADULT_PRODUCT")) {
        // A separate, documented decision; neither age proof nor a generic
        // approval can reclassify explicit content or release the whole category.
        if (record.contentClassification === "SEXUALLY_EXPLICIT" || record.policyReviewStatus === "BLOCKED" && (!input.acknowledgeBlocked || input.notes.length<80) || input.classification !== "ADULT_PRODUCT" || !input.adultReview) throw new Error("RESTRICTED");
        const fingerprint = "images" in record ? productReviewFingerprint(record) : categoryReviewFingerprint(record);
        if (fingerprint !== input.adultReview.fingerprint) throw new Error("STALE_REVIEW");
        if ("images" in record && !(await privateReviewMedia([record], tx)).get(record.id)?.ready) throw new Error("PRIVATE_MEDIA_REQUIRED");
      }
      const channels: DistributionChannel[] = record.distributionChannels.filter(channel => channel !== input.channel);
      if (approved) channels.push(input.channel as DistributionChannel);
      const status=approved ? PlayStoreStatus.PLAY_ALLOWED : input.action === "BLOCK" ? PlayStoreStatus.PLAY_BLOCKED : PlayStoreStatus.PLAY_REVIEW_REQUIRED;
      const data = { distributionChannels: channels,
        ...(input.channel==='APP_STORE'?{appStoreStatus:status}:{playStoreStatus:status,playStoreReviewedAt:new Date(),playStoreReviewedBy:admin.id,playStoreReviewNotes:input.notes}),
        ...(approved ? { contentClassification: input.classification as ContentClassification, policyReviewStatus: PolicyReviewStatus.APPROVED } : {}),
      };
      const updated = input.entity === "PRODUCT" ? await tx.product.update({ where: { id: input.id }, data }) : await tx.category.update({ where: { id: input.id }, data });
      await tx.adminAuditLog.create({ data: { actorId: admin.id, actorEmail: admin.email, action: `${input.channel}_${input.action}`, resource: input.entity, resourceId: input.id, metadata: { notes: input.notes, reviewedImages: true, reviewedDescription: true, ...(input.adultReview ? { adultReview: input.adultReview } : {}) } } });
      return { id: updated.id, appStoreStatus: updated.appStoreStatus,playStoreStatus:updated.playStoreStatus };
    });
    return privateResponse(apiSuccess(result));
  } catch (error) {
    if (error instanceof z.ZodError) return privateResponse(apiError("Revise os dados da aprovação.", 422));
    if (error instanceof Error && error.message === "RESTRICTED") return privateResponse(apiError("Conteúdo restrito não pode ser aprovado neste fluxo.", 403));
    if (error instanceof Error && error.message === "NOT_FOUND") return privateResponse(apiError("Cadastro não encontrado.", 404));
    if (error instanceof Error && ["STALE_REVIEW", "PRIVATE_MEDIA_REQUIRED"].includes(error.message)) return privateResponse(apiError("Refaça a conferência do cadastro e das imagens privadas.", 409));
    return privateResponse(apiError("Não foi possível alterar a distribuição.", 403));
  }
}
