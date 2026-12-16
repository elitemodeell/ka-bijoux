import { Prisma } from '@prisma/client';
import { prisma } from './prisma';

// Publication is per photograph, not merely per product. Historical originals
// remain available to administrators without entering the customer gallery.
export async function approvedAdultGalleryUrls(productIds: string[], db: Pick<Prisma.TransactionClient, '$queryRaw'> = prisma) {
  if (!productIds.length) return new Set<string>();
  const rows = await db.$queryRaw<Array<{ url: string }>>(Prisma.sql`
    SELECT DISTINCT u.url FROM ka_catalog_private.photo_publication_approvals a
    CROSS JOIN LATERAL unnest(a.approved_image_urls) AS u(url)
    JOIN public.products p ON p.id=a.product_id AND p.sku IS NOT DISTINCT FROM a.sku AND p."blingId"=a.bling_id
    JOIN public.adult_media m ON m.id=substring(u.url from length('/api/adult/media/')+1)
      AND m."productId"=p.id AND m.bucket='adult-products-private' AND m."sourceRetiredAt" IS NOT NULL
    WHERE a.product_id IN (${Prisma.join([...new Set(productIds)])}) AND a.revoked_at IS NULL
      AND u.url LIKE '/api/adult/media/%'
  `);
  return new Set(rows.map(row => row.url));
}

export async function approvedAdultPhoto(productId: string, mediaId: string) {
  return (await approvedAdultGalleryUrls([productId])).has(`/api/adult/media/${mediaId}`);
}
