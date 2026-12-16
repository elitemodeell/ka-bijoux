import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { approvedAdultGalleryUrls } from './adult-gallery-approval';
import {adultInventoryBalance} from './adult-inventory-balance';

export const ADULT_STOCK_AUDIT = "ADULT_BLING_RECONCILED";
// Findings from the registered images inspected on 2026-12-14. These are
// review prompts, never approval or evidence of the physical item's identity.
export function adultVisualReviewNotes(sku: string | null, currentApprovedGallery=false) {
  // Historical prompts apply only until their exact original/gallery review is
  // completed. They are not permanent SKU restrictions after a verified fix.
  if(currentApprovedGallery)return [];
  const notes: string[] = [];
  if (["3104000004694","3104000002208","3104000004688","3104000003408","3104000004392"].includes(sku ?? "")) notes.push("A foto cadastrada contém selo −30%. Confirmar a promoção antes de reutilizar essa imagem; nenhum desconto foi alterado.");
  if (sku === "3104000004694") notes.push("O nome informa Rosa; a foto mostra peças claras. Conferir cor/modelo na unidade física e na foto original. Manter o bloqueio de conteúdo.");
  if (sku === "3104000004708") notes.push("Nome KA: Jonumete; Bling/embalagem: Janumete. Confirmar a grafia comercial antes de editar o cadastro.");
  if (sku === "3104000004688") notes.push("Confirmar apresentação spray e volume de 40 ml com a embalagem/unidade física.");
  return notes;
}
export const PROOF_MAX_AGE_MS = 24 * 60 * 60 * 1000;
export const adultReviewInclude = { category: true, subcategory: true, images: { orderBy: { order: "asc" as const } }, variations: { where: { active: true } } };
export type ReviewProduct = Prisma.ProductGetPayload<{ include: typeof adultReviewInclude }>;
export type StockProof = { sku: string; blingId: string; price: number; stock: number; active: boolean; format: string; observedAt: string; source: string };
export class CommercialReviewError extends Error {
  constructor(message: string, public status = 409) { super(message); }
}
const sha = (value: string) => createHash("sha256").update(value).digest("hex");
// Keep the reviewed legacy batch visible after the existing database photo gate
// hides a row whose previously missing ERP identity has just been corrected.
// This list grants no publication, media or purchase permission.
export const adultReviewSkus = ["3104000004707","3104000004804","3104000004794","3104000004792","3104000004723","3104000004310","3104000004311","3104000004712","3104000002208","3104000004708","3104000004703","3104000004694","3104000004705","3104000001491","3104000004711","3104000004688","3104000004710","3104000004704","3104000004380","3104000003408","3104000004392","3104000004713"];
export const adultReviewWhere: Prisma.ProductWhereInput = { category: { is: { slug: "sex-shop" } } };

export function reviewFingerprint(value: unknown) { return sha(JSON.stringify(value)); }
export function productReviewFingerprint(p: ReviewProduct) {
  return reviewFingerprint({ id: p.id, sku: p.sku, blingId: p.blingId, name: p.name, description: p.description, price: String(p.price), promotionalPrice: String(p.promotionalPrice), stock: p.stock, category: p.categoryId, subcategory: p.subcategoryId, images: p.images.map(i => sha(i.url)), variations: p.variations, policy: p.policyReviewStatus, updatedAt: p.updatedAt.toISOString() });
}
export function categoryReviewFingerprint(c: { id: string; name: string; slug: string; parentId: string | null; active: boolean; policyReviewStatus: string }) {
  return reviewFingerprint({ id: c.id, name: c.name, slug: c.slug, parentId: c.parentId, active: c.active, policy: c.policyReviewStatus });
}
export function validateStockProof(proof: StockProof, now = Date.now(), maxAge = PROOF_MAX_AGE_MS) {
  const time = Date.parse(proof.observedAt);
  return ["authorized-connected-Bling", "official-backend-Bling"].includes(proof.source) && /^310400\d{7}$/.test(proof.sku) && /^\d{8,16}$/.test(proof.blingId) && Number.isFinite(proof.price) && proof.price > 0 && Number.isSafeInteger(proof.stock) && proof.stock >= 0 && proof.format === "S" && Number.isFinite(time) && time <= now && now - time <= maxAge;
}
export function stockReconciliation(p: { sku: string | null; blingId: string | null; stock: number; price: unknown; variations: unknown[] }, proof: StockProof, hasOrders: boolean, now = Date.now(), previousErpStock?: number) {
  if (!validateStockProof(proof, now, 15 * 60 * 1000) || !proof.active || p.sku !== proof.sku || p.blingId && p.blingId !== proof.blingId || Math.round(Number(p.price) * 100) !== Math.round(proof.price * 100) || p.variations.length) throw new CommercialReviewError("Identidade, preço ou formato do estoque exige conferência.");
  // The first reconciliation can mirror ERP when no local orders exist. Later
  // refreshes never restore units already consumed locally without review.
  return { stock: adultInventoryBalance(p.stock,proof.stock,previousErpStock,hasOrders), blingId: proof.blingId };
}

export async function stockProofs(ids: string[], tx: Pick<Prisma.TransactionClient, "adminAuditLog"> = prisma) {
  const rows = await tx.adminAuditLog.findMany({ where: { action: ADULT_STOCK_AUDIT, resource: "PRODUCT", resourceId: { in: ids } }, orderBy: { createdAt: "desc" }, distinct: ["resourceId"], select: { resourceId: true, metadata: true } });
  return new Map(rows.filter(row => row.resourceId).map(row => [row.resourceId!, (row.metadata as unknown as { proof?: StockProof })?.proof]));
}
export function technicalBlockers(p: ReviewProduct, proof: StockProof | undefined, privateMediaReady: boolean, localFulfilment = false) {
  const reasons: string[] = [];
  if (!proof || !validateStockProof(proof) || !proof.active || p.sku !== proof.sku || p.blingId !== proof.blingId) reasons.push("Conferência recente do Bling pendente");
  if (proof && Number(p.price) !== proof.price) reasons.push("Preço diverge do Bling");
  if (p.stock <= 0 || proof && proof.stock <= 0) reasons.push("Sem estoque confirmado");
  if (proof && p.stock > proof.stock) reasons.push("Estoque local excede o saldo do Bling");
  if (!privateMediaReady) reasons.push("Imagem privada incompleta ou origem ainda pública");
  if (!p.category.active || p.category.slug !== "sex-shop" || p.subcategory && (!p.subcategory.active || p.subcategory.parentId !== p.categoryId)) reasons.push("Vínculo de categoria exige correção");
  if (!["ADULT_PRODUCT", "SEXUALLY_EXPLICIT"].includes(p.contentClassification)) reasons.push("Classificação adulta exige revisão");
  if (!p.description.trim()) reasons.push("Cadastro comercial exige revisão");
  if (!localFulfilment && [p.weight, p.height, p.width, p.length].some(value => !(Number(value) > 0))) reasons.push("Dados de frete incompletos");
  return reasons;
}
export async function privateReviewMedia(products: ReviewProduct[], tx: Pick<Prisma.TransactionClient, "adultMedia" | '$queryRaw'> = prisma) {
  const rows = await tx.adultMedia.findMany({ where: { productId: { in: products.map(p => p.id) }, bucket: "adult-products-private", sourceRetiredAt: { not: null } } });
  const byHash = new Map(rows.map(m => [m.sourceHash, m]));
  const approved = await approvedAdultGalleryUrls(products.map(p=>p.id), tx);
  return new Map(products.map(p => {
    const urls = [...p.images.map(i => i.url), ...p.variations.map(v => v.imageUrl).filter((url): url is string => !!url)];
    const media = urls.map(url => { const mapped = byHash.get(sha(url)); return mapped?.productId === p.id ? mapped : rows.find(m => url === `/api/adult/media/${m.id}` && m.productId === p.id); });
    const images = media.filter((m): m is NonNullable<typeof m> => !!m).map(m => `/api/adult/media/${m.id}`).filter(url=>approved.has(url));
    return [p.id, { ready: images.length > 0 && p.variations.every(v=>!!v.imageUrl && images.includes(v.imageUrl)), images }];
  }));
}

export async function reconcileAdultStock(records: StockProof[], actor: { id: string; email: string } | null, operator = "authenticated-administrator") {
  if (!records.length || records.length > 22 || new Set(records.map(r => r.sku)).size !== records.length || new Set(records.map(r => r.blingId)).size !== records.length) throw new CommercialReviewError("Lote de estoque inválido.", 422);
  return prisma.$transaction(async tx => {
    const products = await tx.product.findMany({ where: { AND: [adultReviewWhere, { sku: { in: records.map(r => r.sku) } }] }, include: adultReviewInclude });
    if (products.length !== records.length) throw new CommercialReviewError("O lote mudou. Refaça a conferência.");
    const collisions = await tx.product.count({ where: { blingId: { in: records.map(r => r.blingId) }, id: { notIn: products.map(p => p.id) } } });
    if (collisions) throw new CommercialReviewError("Identificador do Bling já vinculado a outro produto.");
    const previousProofs=await stockProofs(products.map(p=>p.id),tx);
    const results = [];
    for (const p of products) {
      const proof = records.find(r => r.sku === p.sku)!;
      const hasOrders = await tx.orderItem.count({ where: { productId: p.id } }) > 0;
      const previous=previousProofs.get(p.id), previousStock=previous?.source==='official-backend-Bling'&&previous.sku===p.sku&&previous.blingId===p.blingId&&Number.isSafeInteger(previous.stock)?previous.stock:undefined;
      const data = stockReconciliation(p, proof, hasOrders,Date.now(),previousStock);
      const changed = await tx.product.updateMany({ where: { id: p.id, stock: p.stock, updatedAt: p.updatedAt }, data });
      if (changed.count !== 1) throw new CommercialReviewError("Estoque mudou durante a conferência.");
      const actual = await tx.product.findUniqueOrThrow({ where: { id: p.id }, select: { stock: true, blingId: true, active: true, publicationStatus: true, distributionChannels: true, purchaseMode: true, policyReviewStatus: true, price: true, promotionalPrice: true } });
      if (actual.stock !== data.stock || actual.blingId !== data.blingId || String(actual.price) !== String(p.price) || String(actual.promotionalPrice) !== String(p.promotionalPrice) || actual.policyReviewStatus !== p.policyReviewStatus) throw new CommercialReviewError("A conferência encontrou uma alteração inesperada. Nenhum saldo foi aplicado.");
      await tx.adminAuditLog.create({ data: { actorId: actor?.id, actorEmail: actor?.email, action: ADULT_STOCK_AUDIT, resource: "PRODUCT", resourceId: p.id, metadata: { operator, proof, before: { stock: p.stock, blingId: p.blingId, active: p.active, publicationStatus: p.publicationStatus }, after: { ...actual, price: String(actual.price), promotionalPrice: String(actual.promotionalPrice) }, localOrdersPreserved: hasOrders, pricesChanged: false, approvalsChanged: false, databasePublicationGatePreserved: true } } });
      results.push({ id: p.id, sku: p.sku, before: p.stock, after: actual.stock, linkedBlingId: actual.blingId, active: actual.active, publicationStatus: actual.publicationStatus });
    }
    return results;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 30000 });
}

type Decision = { entity: "PRODUCT" | "CATEGORY"; action: "APPROVE" | "BLOCK" | "REVIEW_REQUIRED"; items: { id: string; fingerprint: string }[]; notes: string; reviewedImages: boolean; reviewedDescription: boolean; acknowledgeBlocked?: boolean };
export async function decideAdultReview(input: Decision, actor: { id: string; email: string; role: string }) {
  return prisma.$transaction(async tx => {
    const ids = input.items.map(i => i.id);
    if (!ids.length || ids.length > 22 || new Set(ids).size !== ids.length) throw new CommercialReviewError("Seleção inválida.", 422);
    if (input.action === "APPROVE" && (!input.reviewedImages || !input.reviewedDescription)) throw new CommercialReviewError("Confirme a revisão das fotos e descrições.", 422);
    const records = input.entity === "PRODUCT"
      ? await tx.product.findMany({ where: { AND: [adultReviewWhere, { id: { in: ids } }] }, include: adultReviewInclude })
      : await tx.category.findMany({ where: { id: { in: ids }, active: true, OR: [{ slug: "sex-shop" }, { slug: { startsWith: "sex-shop-" } }] } });
    if (records.length !== ids.length) throw new CommercialReviewError("Cadastro adulto não encontrado.", 404);
    const products = input.entity === "PRODUCT" ? records as ReviewProduct[] : [];
    const proofs = products.length ? await stockProofs(ids, tx) : new Map<string, StockProof>();
    const media = products.length ? await privateReviewMedia(products, tx) : new Map();
    const fulfilment = input.action==='APPROVE' ? await tx.storeSettings.findFirst({select:{storePickupEnabled:true,mototaxiEnabled:true}}) : null;
    const localFulfilment = Boolean(fulfilment?.storePickupEnabled || fulfilment?.mototaxiEnabled);
    // Validate the entire selection before any write; an invalid row rolls back
    // the batch, including its audit trail. No client field controls stock/flags.
    for (const record of records) {
      const fingerprint = input.entity === "PRODUCT" ? productReviewFingerprint(record as ReviewProduct) : categoryReviewFingerprint(record as any);
      if (input.items.find(i => i.id === record.id)?.fingerprint !== fingerprint) throw new CommercialReviewError("O cadastro mudou. Atualize antes de decidir.");
      if (record.policyReviewStatus === "BLOCKED" && input.action !== "BLOCK" && !(input.acknowledgeBlocked && ["SUPER_ADMIN", "ADMIN"].includes(actor.role) && input.notes.trim().length >= 80)) throw new CommercialReviewError("Este bloqueio exige decisão específica de um administrador e justificativa detalhada.", 403);
      if (input.action !== "APPROVE") continue;
      if (input.entity === "PRODUCT") {
        const reasons = technicalBlockers(record as ReviewProduct, proofs.get(record.id), media.get(record.id)?.ready === true, localFulfilment);
        if (reasons.length) throw new CommercialReviewError(`${(record as ReviewProduct).sku}: ${reasons.join("; ")}`);
      } else {
        const candidates = await tx.product.findMany({ where: { AND: [adultReviewWhere, { policyReviewStatus: "APPROVED", OR: [{ categoryId: record.id }, { subcategoryId: record.id }] }] }, include: adultReviewInclude });
        const candidateProofs = await stockProofs(candidates.map(p => p.id), tx), candidateMedia = await privateReviewMedia(candidates, tx);
        if (!candidates.some(p => technicalBlockers(p, candidateProofs.get(p.id), candidateMedia.get(p.id)?.ready === true, localFulfilment).length === 0)) throw new CommercialReviewError("A categoria precisa ter um produto individualmente aprovado e tecnicamente apto.");
      }
    }
    const now = new Date(), status = input.action === "APPROVE" ? "APPROVED" : input.action === "BLOCK" ? "BLOCKED" : "REVIEW_REQUIRED";
    for (const record of records) {
      const data = { policyReviewStatus: status as "APPROVED" | "BLOCKED" | "REVIEW_REQUIRED", policyReviewedAt: now, policyReviewedBy: actor.id, policyReviewNotes: input.notes,
        ...(input.action==='APPROVE'?{distributionChannels:[...new Set([...(record.distributionChannels??[]),'WEB_FULL' as const])]}:{}) };
      if (input.entity === "PRODUCT") {
        const updated = await tx.product.update({ where: { id: record.id }, data: {...data,...(input.action==='APPROVE'?{active:true,publicationStatus:'PUBLISHED' as const,purchaseMode:(record as ReviewProduct).variations.length?'OPTIONS':'SINGLE'}:{})} });
        if(input.action==='APPROVE' && (!updated.active || updated.publicationStatus!=='PUBLISHED')) throw new CommercialReviewError('A fotografia original ainda precisa de aprovação comprovada.');
      }
      else await tx.category.update({ where: { id: record.id }, data });
      await tx.adminAuditLog.create({ data: { actorId: actor.id, actorEmail: actor.email, action: `ADULT_WEB_${input.action}`, resource: input.entity, resourceId: record.id, metadata: { notes: input.notes, reviewedImages: input.reviewedImages, reviewedDescription: input.reviewedDescription, previousStatus: record.policyReviewStatus, status, distribution: "WEB_FULL", appChannelsUnchanged: true, flagsChanged: false } } });
    }
    return { ids, status, reviewedAt: now.toISOString(), reviewedBy: actor.id, flagsChanged: false, appChannelsChanged: false };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 30000 });
}
