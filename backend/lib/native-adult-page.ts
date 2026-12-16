import { Prisma } from '@prisma/client';
import { prisma } from './prisma';
import { hasReviewedNativeAccess, mobileDistribution } from './distribution-context';

export type AdultPage = { ids: string[]; products: unknown[]; total: number; categories: Array<{id:string; name:string; slug:string; count:number; image:string|null}> };
// Only scalar commercial references enter SQL; photos and full cards are fetched
// for LIMIT/OFFSET ids only. The existing serializer remains a second defence.
export function nativeAdultPageQuery(params: URLSearchParams) {
  const channel=mobileDistribution();
  const status=Prisma.raw(channel==='APP_STORE'?'"appStoreStatus"':'"playStoreStatus"');
  const page = Math.max(1, Math.floor(Number(params.get('page')) || 1));
  const size = Math.min(50, Math.max(1, Math.floor(Number(params.get('pageSize')) || 20)));
  const search = params.get('q')?.trim() ?? '';
  const searchTokens=search.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/\s+/).filter(Boolean);
  const searchable=Prisma.sql`translate(lower(concat_ws(' ',name,sku,brand,product_slug,ean,description,category_name,sname)), 'áàâãäéèêëíìîïóòôõöúùûüç-', 'aaaaaeeeeiiiiooooouuuuc ')`;
  const searchWhere=searchTokens.length?Prisma.join(searchTokens.map(term=>Prisma.sql`strpos(${searchable},${term})>0`),' AND '):Prisma.sql`true`;
  const sub = params.get('subcategory') ?? '';
  const category=params.get('category')??params.get('cat')??'';
  const min=params.get('minPrice')===null?null:Number(params.get('minPrice'));
  const max=params.get('maxPrice')===null?null:Number(params.get('maxPrice'));
  const sort = params.get('sort');
  const order = sort === 'price_asc' ? Prisma.sql`price ASC, id ASC` : sort === 'price_desc' ? Prisma.sql`price DESC, id ASC` : sort === 'best_sellers' ? Prisma.sql`"soldCount" DESC, id ASC` : Prisma.sql`"createdAt" DESC, id ASC`;
  return Prisma.sql`WITH source AS MATERIALIZED (
    SELECT a.metadata->'proof'->>'sku' AS sku, a.metadata->'proof'->>'blingId' AS "blingId",
      CASE WHEN jsonb_typeof(a.metadata->'proof'->'price')='number' THEN (a.metadata->'proof'->>'price')::numeric END AS price,
      CASE WHEN jsonb_typeof(a.metadata->'proof'->'stock')='number' THEN (a.metadata->'proof'->>'stock')::numeric END AS stock
    FROM public.products p JOIN LATERAL (
      SELECT metadata FROM public.admin_audit_logs WHERE resource='PRODUCT' AND "resourceId"=p.id
        AND action='ADULT_BLING_RECONCILED' ORDER BY "createdAt" DESC,id DESC LIMIT 1
    ) a ON true
    WHERE p."categoryId"='cat-sex-shop' AND p.active AND ${channel}::"DistributionChannel"=ANY(p."distributionChannels")
      AND a.metadata->'proof'->>'source'='official-backend-Bling' AND a.metadata->'proof'->>'active'='true'
      AND a.metadata->'proof'->>'format'='S'
      AND a.metadata->'proof'->>'sku'=p.sku AND a.metadata->'proof'->>'blingId'=p."blingId"
  ), eligible AS MATERIALIZED (
    SELECT p.id, p.name, p.sku, p.brand, p.slug AS product_slug,p.ean,p.description,c.name AS category_name,
      p.price, p."createdAt", p."soldCount", p.featured, p."isNew", c.slug AS category, s.id AS sid, s.slug, s.name AS sname, photo.url
    FROM public.products p JOIN public.categories c ON c.id=p."categoryId"
    LEFT JOIN public.categories s ON s.id=p."subcategoryId"
    JOIN LATERAL (SELECT i.url FROM public.product_images i JOIN public.adult_media m
      ON m.id=substring(i.url from length('/api/adult/media/')+1) AND m."productId"=p.id
      AND m.bucket='adult-products-private' AND m."sourceRetiredAt" IS NOT NULL
      WHERE i."productId"=p.id AND i.url LIKE '/api/adult/media/' || p.id || '~gallery~%'
        AND EXISTS (SELECT 1 FROM ka_catalog_private.photo_publication_approvals a WHERE a.product_id=p.id
          AND a.bling_id=p."blingId" AND a.sku IS NOT DISTINCT FROM p.sku AND a.revoked_at IS NULL AND i.url=ANY(a.approved_image_urls))
      ORDER BY i."order", i.id LIMIT 1) photo ON true
    WHERE p.active AND p."contentClassification"='ADULT_PRODUCT' AND p."publicationStatus"='PUBLISHED'
      AND p.${status}='PLAY_ALLOWED' AND p."policyReviewStatus"='APPROVED' AND ${channel}::"DistributionChannel"=ANY(p."distributionChannels")
      AND p.price>0 AND p.stock>0 AND (p."promotionalPrice" IS NULL OR p."promotionalPrice"<=0 OR p."promotionalPrice">=p.price)
      AND (p."purchaseMode" IS NULL OR p."purchaseMode"<>'REVIEW')
      AND c.active AND c.${status}='PLAY_ALLOWED' AND c."policyReviewStatus"='APPROVED' AND ${channel}::"DistributionChannel"=ANY(c."distributionChannels")
      AND c."contentClassification" IN ('GENERAL','LINGERIE_NEUTRAL','ADULT_PRODUCT')
      AND (s.id IS NULL OR (s.active AND s.${status}='PLAY_ALLOWED' AND s."policyReviewStatus"='APPROVED'
        AND ${channel}::"DistributionChannel"=ANY(s."distributionChannels") AND s."contentClassification" IN ('GENERAL','LINGERIE_NEUTRAL','ADULT_PRODUCT')))
      AND ((NOT EXISTS (SELECT 1 FROM public.product_variations v WHERE v."productId"=p.id AND v.active)
        AND (p."purchaseMode" IS NULL OR p."purchaseMode"<>'OPTIONS')
        AND EXISTS (SELECT 1 FROM source b WHERE b.sku=p.sku AND (p."blingId" IS NULL OR b."blingId"=p."blingId") AND b.price=p.price AND b.stock>0))
      OR ((p."purchaseMode" IS NULL OR p."purchaseMode"<>'SINGLE') AND EXISTS (
        SELECT 1 FROM public.product_variations v JOIN source b ON b.sku=v.sku AND b.price=p.price+v."priceModifier" AND b.stock>0
        JOIN public.adult_media vm ON vm.id=substring(v."imageUrl" from length('/api/adult/media/')+1)
          AND vm."productId"=p.id AND vm.bucket='adult-products-private' AND vm."sourceRetiredAt" IS NOT NULL
        WHERE v."productId"=p.id AND v.active AND (CASE WHEN p."sharedVariationStock" AND NOT EXISTS (
          SELECT 1 FROM public.product_variations sibling WHERE sibling."productId"=p.id AND sibling.active AND sibling.sku IS DISTINCT FROM v.sku
        ) THEN p.stock ELSE v.stock END)>0 AND (v."imageUrl" LIKE '/api/adult/media/' || p.id || '~' || v.id || '~%'
          OR v."imageUrl" LIKE '/api/adult/media/' || p.id || '~gallery~%'))))
  ), filtered AS MATERIALIZED (
    SELECT * FROM eligible WHERE (${sub}='' OR slug=${sub}) AND (${category}='' OR category=${category})
      AND (${min}::numeric IS NULL OR price>=${min}::numeric) AND (${max}::numeric IS NULL OR price<=${max}::numeric)
      AND (${params.get('featured')==='true'}=false OR featured) AND (${params.get('new')==='true'}=false OR "isNew")
      AND ${params.get('promo')!=='true'} AND (${searchWhere})
  ), selected AS MATERIALIZED (SELECT * FROM filtered ORDER BY ${order} LIMIT ${size} OFFSET ${(page-1)*size}), cards AS (
    SELECT jsonb_build_object('id',p.id,'sku',p.sku,'blingId',p."blingId",'name',p.name,'slug',p.slug,'description',null,
      'brand',p.brand,'ean',p.ean,'price',p.price,'promotionalPrice',p."promotionalPrice",'stock',p.stock,
      'purchaseMode',p."purchaseMode",'sharedVariationStock',p."sharedVariationStock",'assortedColors',p."assortedColors",'fixedColor',p."fixedColor",
      'featured',p.featured,'contentClassification',p."contentClassification",'isNew',p."isNew",
      'category',jsonb_build_object('name',c.name,'slug',c.slug),
      'subcategory',CASE WHEN f.sid IS NULL THEN NULL ELSE jsonb_build_object('id',f.sid,'name',f.sname,'slug',f.slug) END,
      'images',jsonb_build_array(jsonb_build_object('url',f.url,'alt',p.name)),
      'variations',COALESCE((SELECT jsonb_agg(jsonb_build_object('id',v.id,'sku',v.sku,'name',v.name,'value',v.value,
        'imageUrl',v."imageUrl",'stock',v.stock,'priceModifier',v."priceModifier",'isDefault',v."isDefault",'order',v."order") ORDER BY v."order",v.id)
        FROM public.product_variations v WHERE v."productId"=p.id AND v.active),'[]'::jsonb)) AS card,
        f.price,f."createdAt",f."soldCount",f.id
    FROM selected f JOIN public.products p ON p.id=f.id JOIN public.categories c ON c.id=p."categoryId"
  ), facets AS (
    SELECT sid AS id, sname AS name, slug, count(*)::int AS count, min(url) AS image FROM eligible WHERE sid IS NOT NULL GROUP BY sid,sname,slug
  ) SELECT jsonb_build_object('ids',COALESCE((SELECT jsonb_agg(id) FROM selected),'[]'::jsonb),
    'products',COALESCE((SELECT jsonb_agg(card ORDER BY ${order}) FROM cards),'[]'::jsonb),
    'total',(SELECT count(*)::int FROM filtered),'categories',COALESCE((SELECT jsonb_agg(facets ORDER BY name) FROM facets),'[]'::jsonb)) AS page`;
}
export async function readNativeAdultPage(params: URLSearchParams): Promise<AdultPage> {
  if (!hasReviewedNativeAccess()) throw new Error('Current adult authorization required');
  const rows = await prisma.$queryRaw<Array<{page:AdultPage}>>(nativeAdultPageQuery(params));
  return rows[0].page;
}
