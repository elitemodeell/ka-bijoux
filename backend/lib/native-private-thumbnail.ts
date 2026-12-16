import {Prisma} from '@prisma/client';
import {mobileDistribution} from './distribution-context';
import { prisma } from './prisma';
import type { AdultMedia } from '@prisma/client';
// One indexed, current read replaces separate media/product/category queries.
// This must run after authenticated current-age authorization, even on byte hits.
export async function findApprovedNativeMedia(id: string): Promise<AdultMedia | null> {
  const channel=mobileDistribution(),status=Prisma.raw(channel==='APP_STORE'?'"appStoreStatus"':'"playStoreStatus"');
  const rows = await prisma.$queryRaw<AdultMedia[]>`SELECT m.* FROM public.adult_media m
    JOIN public.products p ON p.id=m."productId"
    JOIN public.categories c ON c.id=p."categoryId"
    LEFT JOIN public.categories s ON s.id=p."subcategoryId"
    WHERE m.id=${id} AND m.bucket='adult-products-private' AND m."sourceRetiredAt" IS NOT NULL
    AND EXISTS (SELECT 1 FROM ka_catalog_private.photo_publication_approvals a WHERE a.product_id=p.id
      AND a.bling_id=p."blingId" AND a.sku IS NOT DISTINCT FROM p.sku AND a.revoked_at IS NULL
      AND '/api/adult/media/'||m.id=ANY(a.approved_image_urls))
    AND p.active AND p."publicationStatus"='PUBLISHED' AND (p."purchaseMode" IS NULL OR p."purchaseMode"<>'REVIEW')
    AND p.price>0 AND p.stock>0 AND p."contentClassification"='ADULT_PRODUCT'
    AND p.${status}='PLAY_ALLOWED' AND p."policyReviewStatus"='APPROVED' AND ${channel}::"DistributionChannel"=ANY(p."distributionChannels")
    AND c.active AND c.${status}='PLAY_ALLOWED' AND c."policyReviewStatus"='APPROVED' AND ${channel}::"DistributionChannel"=ANY(c."distributionChannels")
    AND c."contentClassification" IN ('GENERAL','LINGERIE_NEUTRAL','ADULT_PRODUCT')
    AND (s.id IS NULL OR (s.active AND s.${status}='PLAY_ALLOWED' AND s."policyReviewStatus"='APPROVED'
      AND ${channel}::"DistributionChannel"=ANY(s."distributionChannels") AND s."contentClassification" IN ('GENERAL','LINGERIE_NEUTRAL','ADULT_PRODUCT'))) LIMIT 1`;
  return rows[0] ?? null;
}
const bytes = new Map<string, { data: Buffer; at: number }>();
const pending = new Map<string, Promise<Buffer>>();
let size = 0;
export async function privateThumbnail(key: string, load: () => Promise<Buffer>) {
  const hit = bytes.get(key);
  if (hit && Date.now() - hit.at < 60_000) return hit.data;
  if (hit) { size -= hit.data.length; bytes.delete(key); }
  const current = pending.get(key);
  if (current) return current;
  const request = load();
  pending.set(key, request);
  let data: Buffer;
  try { data = await request; } finally { if (pending.get(key) === request) pending.delete(key); }
  if (data.length <= 512_000) {
    while (bytes.size >= 64 || size + data.length > 8 * 1024 * 1024) { const oldest = bytes.keys().next().value; if (!oldest) break; size -= bytes.get(oldest)!.data.length; bytes.delete(oldest); }
    bytes.set(key, { data, at: Date.now() }); size += data.length;
  }
  return data;
}
