import { canReadAdult, adultDenied, generalCatalogWhere, privateResponse } from "@/lib/adult-access";
import { isRestrictedProduct } from "@/lib/adult-policy";
import { adultWebProductWhere } from "@/lib/adult-storefront";
import { privateAdultMedia } from "@/lib/adult-media";
import { NextRequest } from "next/server";
import { isKaCatalogAsset, isOfficialCatalogPhoto, visibleCatalogPhotos } from "@/lib/catalog-photo";
import { Prisma, ProductEnrichmentStatus, ProductImportSource, ProductPublicationStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { catalogCardMetrics } from "@/lib/catalog-card-metrics";
import { catalogSearchAlternatives, catalogSearchRank } from "@/lib/catalog-search";
import { catalogPurchaseBlocked, catalogPurchaseModes, validateCatalogOptions } from "@/lib/catalog-purchase-mode";
import { saleReadyProduct, variationsShareSkuInventory } from "@/lib/catalog-storefront-eligibility";
import { requireAdmin } from "@/lib/auth";
import { apiSuccess, apiError, slugify } from "@/lib/utils";
import { getPublicCategoryName } from "@/lib/catalog";
import {
  findBlingProductForSource,
  isAdultImageUrl,
  type ProductCardProduct,
} from "@/lib/bling-catalog";
import {
  getProductCatalogLine,
  matchesCatalogLine,
  type CatalogLine,
} from "@/lib/product-line";

const productInclude = {
  category: true,
  subcategory: true,
  images: { where: visibleCatalogPhotos, orderBy: { order: "asc" as const }, take: 1 },
  variations: { where: { active: true }, orderBy: { order: "asc" as const } },
};

const productListSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  price: true,
  promotionalPrice: true,
  stock: true,
  purchaseMode: true,
  sharedVariationStock: true,
  featured: true,
  isNew: true,
  brand: true,
  sku: true,
  blingId: true,
  ean: true,
  contentClassification: true,
  category: { select: { name: true, slug: true, contentClassification: true } },
  subcategory: { select: { name: true, slug: true } },
  images: {
    where: visibleCatalogPhotos,
    orderBy: { order: "asc" as const },
    take: 1,
    select: { url: true, alt: true },
  },
  variations: {
    where: { active: true },
    orderBy: { order: "asc" as const },
    select: {
      id: true,
      sku: true,
      name: true,
      value: true,
      imageUrl: true,
      stock: true,
      priceModifier: true,
      isDefault: true,
      order: true,
    },
  },
};

const DB_QUERY_TIMEOUT_MS = 5000;

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number(searchParams.get("page") ?? 1) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") ?? 20) || 20));
    const category = searchParams.get("category") ?? searchParams.get("cat");
    const subcategory = searchParams.get("subcategory");
    const search = searchParams.get("q");
    const featured = searchParams.get("featured") === "true";
    const isNew = searchParams.get("new") === "true";
    const promo = searchParams.get("promo") === "true";
    const sort = searchParams.get("sort") ?? searchParams.get("ordem") ?? "createdAt";
    const exactPrice = searchParams.get("price");
    const minPrice = searchParams.get("minPrice");
    const maxPrice = searchParams.get("maxPrice");
    const withImage = searchParams.get("withImage") === "true";
    const suggestionsOnly = searchParams.get("suggestions") === "true";
    if (suggestionsOnly && (!search || search.trim().length < 3)) {
      return apiSuccess({ products: [], total: 0, page, pageSize, totalPages: 0, hasMoreCandidates: false });
    }
    const catalogLine = getRequestedCatalogLine(searchParams, category, subcategory);
    const adultAllowed = await canReadAdult(req);
    if (catalogLine === "adult" && !adultAllowed) return adultDenied();
    const where: Prisma.ProductWhereInput = { active: true, ...(!adultAllowed ? generalCatalogWhere() : {}) };
    if (adultAllowed) where.AND = [{ OR: [generalCatalogWhere(), adultWebProductWhere()] }];
    if (category) where.category = { slug: category };
    if (subcategory) where.subcategory = { slug: subcategory };
    if (featured) where.featured = true;
    if (isNew) where.isNew = true;
    if (promo) where.promotionalPrice = { gt: 0, lt: prisma.product.fields.price };
    if (!category && catalogLine !== "all") {
      where.category = catalogLine === "adult"
        ? { slug: "sex-shop" }
        : { slug: { not: "sex-shop" } };
    }
    if (withImage) where.images = { some: visibleCatalogPhotos };
    const searchAlternatives = search ? catalogSearchAlternatives(search) : [];
    if (searchAlternatives.length) where.OR = searchAlternatives;
    if (exactPrice && exactPrice !== "all") {
      where.price = { equals: Number(exactPrice) };
    } else if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price.gte = Number(minPrice);
      if (maxPrice) where.price.lte = Number(maxPrice);
    }
    const orderBy: Prisma.ProductOrderByWithRelationInput =
      sort === "price_asc" || sort === "menor-preco"
        ? { price: "asc" }
        : sort === "price_desc" || sort === "maior-preco"
          ? { price: "desc" }
          : sort === "best_sellers" || sort === "mais-vendidos"
            ? { soldCount: "desc" }
            : { createdAt: "desc" };

    // Age authorization above always precedes this private, bounded query.
    if (catalogLine === 'adult') {
      const total = await prisma.product.count({ where });
      const rows = await prisma.product.findMany({ where,
        select: { ...productListSelect, images: { ...productListSelect.images, take: undefined } },
        orderBy: [orderBy, { id: 'asc' }], skip: (page - 1) * pageSize, take: pageSize });
      const reviewed = await privateAdultMedia(rows);
      const products = reviewed.map(mapDbProductToCard).filter((p): p is ProductCardProduct => Boolean(p?.image) && !p?.purchaseReviewRequired && Number(p?.stock)>0);
      const metrics = await catalogCardMetrics(products.map(p => p.id));
      return privateResponse(apiSuccess({ products: products.map(p => ({ ...p, description: null, cardMetrics: metrics.get(p.id) })),
        total, page, pageSize, totalPages: Math.ceil(total / pageSize), hasMoreCandidates: false }));
    }

    const candidates = await withTimeout((async () => {
      const all = [];
      let skip = 0;
      while (true) {
        if (suggestionsOnly && skip >= 100) return all;
        const batch = await prisma.product.findMany({
          where,
          select: productListSelect,
          orderBy: [orderBy, { createdAt: "desc" }, { id: "asc" }],
          skip,
          take: suggestionsOnly ? 100 : 500,
        });
        all.push(...batch);
        if (batch.length < 500) return all;
        skip += batch.length;
        if (!suggestionsOnly && skip >= 20_000) throw new Error("Catalog exceeds safe query limit");
      }
    })(), DB_QUERY_TIMEOUT_MS);

    const dbProducts = candidates
      .filter((product) => adultAllowed || !isRestrictedProduct(product))
      .map((product) => mapDbProductToCard(product))
      .filter((product): product is ProductCardProduct => Boolean(product))
      .filter((product) => !withImage || Boolean(product.image))
      .filter((product) => matchesCatalogLine(toProductLineSource(product), catalogLine))
      .map((product) => {
        if (product.catalogLine === "adult") return product;
        const sale = saleReadyProduct(product);
        return sale ? { ...product, ...sale } : null;
      })
      .filter((product): product is ProductCardProduct => Boolean(product));
    if (search) dbProducts.sort((a, b) => catalogSearchRank(a, search) - catalogSearchRank(b, search));
    const total = dbProducts.length;
    const products = dbProducts.slice((page - 1) * pageSize, page * pageSize);
    const metrics = await catalogCardMetrics(products.map((product) => product.id));

    const response = apiSuccess({
      products: await Promise.all(products.map(async (product) => { const card = { ...product, description: null, cardMetrics: metrics.get(product.id) }; return isRestrictedProduct(product) ? privateAdultMedia(card) : card; })),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
      hasMoreCandidates: suggestionsOnly && candidates.length >= 100,
    });
    privateResponse(response);
    return response;
  } catch {
    return apiError("Erro ao buscar produtos.", 500);
  }
}

function mapDbProductToCard(product: Prisma.ProductGetPayload<{ select: typeof productListSelect }>): ProductCardProduct | null {
  const purchaseReviewRequired = catalogPurchaseBlocked(product.purchaseMode, product.variations.length);
  const bling = findBlingProductForSource({
    blingId: product.blingId,
    sku: product.sku,
    slug: product.slug,
    name: product.name,
  });

  const isAdultCategory = isRestrictedProduct(product);
  const rawDbImages = product.images
    .filter(({ url }) => isOfficialCatalogPhoto(url, product.id, product.sku))
    .map((image) => ({ url: image.url, alt: image.alt ?? product.name }));
  const dbImages = isAdultCategory ? rawDbImages : rawDbImages.filter((i) => !isAdultImageUrl(i.url));
  const images = dbImages;
  const promotionalPrice = product.promotionalPrice
      ? Number(product.promotionalPrice)
      : null;
  const category = product.category
    ? { name: getPublicCategoryName(product.category), slug: product.category.slug }
    : null;
  const subcategory = product.subcategory
    ? { name: product.subcategory.name, slug: product.subcategory.slug }
    : null;
  const catalogLine = isAdultCategory ? "adult" : getProductCatalogLine({
    name: product.name,
    categorySlug: category?.slug,
    categoryName: category?.name,
    subcategorySlug: subcategory?.slug,
    subcategoryName: subcategory?.name,
  });

  const variations = (purchaseReviewRequired ? [] : product.variations).map((v) => ({
    id: v.id,
    sku: v.sku,
    name: v.name,
    value: v.value,
    imageUrl: v.imageUrl && isOfficialCatalogPhoto(v.imageUrl, product.id, v.sku, v.id) ? v.imageUrl : null,
    stock: variationsShareSkuInventory(product.sharedVariationStock, product.variations) ? product.stock : v.stock,
    priceModifier: Number(v.priceModifier),
    isDefault: v.isDefault,
    order: v.order,
  }));

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    price: Number(product.price),
    promotionalPrice,
    promo: promotionalPrice,
    badge: product.isNew ? "Novo" : product.featured ? "Destaque" : null,
    stock: purchaseReviewRequired ? 0 : product.stock,
    purchaseReviewRequired,
    sku: product.sku,
    brand: product.brand,
    ean: product.ean,
    blingId: product.blingId ?? bling?.blingId ?? null,
    category,
    subcategory,
    images,
    image: images[0]?.url ?? null,
    sourceOrder: 100000,
    sharedVariationStock: product.sharedVariationStock,
    priceSource: "DATABASE",
    imageSource: dbImages.length ? "DATABASE" : "NONE",
    catalogLine,
    isAdult: catalogLine === "adult",
    variations: variations.length > 0 ? variations : undefined,
  } satisfies ProductCardProduct;
}

function getRequestedCatalogLine(
  searchParams: URLSearchParams,
  category?: string | null,
  subcategory?: string | null
): CatalogLine | "all" {
  const requested = searchParams.get("line");
  if (requested === "adult" || requested === "all") return requested;
  if (requested === "normal") return "normal";
  if (category === "sex-shop" || subcategory?.startsWith("sex-shop-")) return "adult";
  return "normal";
}

function toProductLineSource(product: ProductCardProduct) {
  return {
    name: product.name,
    categorySlug: product.category?.slug,
    categoryName: product.category?.name,
    subcategorySlug: product.subcategory?.slug,
    subcategoryName: product.subcategory?.name,
  };
}

function withTimeout<T>(promise: Promise<T>, ms: number) {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      setTimeout(() => reject(new Error("timeout")), ms);
    }),
  ]);
}

const imageSchema = z.object({
  url: z.string().min(1),
  alt: z.string().optional().nullable(),
  order: z.number().int().optional(),
});

const variationSchema = z.object({
  name: z.string().min(1),
  value: z.string().min(1),
  sku: z.string().trim().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  stock: z.number().int().min(0).default(0),
  priceModifier: z.number().default(0),
  isDefault: z.boolean().default(false),
  order: z.number().int().default(0),
  active: z.boolean().default(true),
});

const createSchema = z.object({
  name: z.string().min(2),
  description: z.string().min(3),
  brand: z.string().trim().optional().nullable(),
  ean: z.string().trim().optional().nullable(),
  benefits: z.string().trim().optional().nullable(),
  howToUse: z.string().trim().optional().nullable(),
  composition: z.string().trim().optional().nullable(),
  careInstructions: z.string().trim().optional().nullable(),
  packageContents: z.string().trim().optional().nullable(),
  price: z.number().positive(),
  promotionalPrice: z.number().positive().optional().nullable(),
  stock: z.number().int().min(0),
  minStock: z.number().int().min(0).default(5),
  weight: z.number().positive(),
  height: z.number().positive(),
  width: z.number().positive(),
  length: z.number().positive(),
  categoryId: z.string(),
  subcategoryId: z.string().optional().nullable(),
  sku: z.string().trim().optional().nullable(),
  blingId: z.string().trim().optional().nullable(),
  importSource: z.nativeEnum(ProductImportSource).optional(),
  enrichmentStatus: z.nativeEnum(ProductEnrichmentStatus).optional(),
  publicationStatus: z.nativeEnum(ProductPublicationStatus).optional(),
  searchTags: z.array(z.string().trim()).optional(),
  assortedColors: z.boolean().default(false),
  purchaseMode: z.enum(catalogPurchaseModes).nullable().optional(),
  fixedColor: z.string().trim().min(1).max(100).optional().nullable(),
  featured: z.boolean().default(false),
  isNew: z.boolean().default(true),
  active: z.boolean().default(true),
  images: z.array(imageSchema).default([]),
  variations: z.array(variationSchema).default([]),
});

export async function POST(req: NextRequest) {
  try {
    await requireAdmin(req);
    const body = await req.json();
    const data = createSchema.parse(body);
    if (data.images.some(({ url }) => !isKaCatalogAsset(url)) ||
        data.variations.some(({ imageUrl }) => imageUrl && !isKaCatalogAsset(imageUrl))) {
      return apiError("Use apenas fotos oficiais da KA Bijoux.", 422);
    }
    const validation = validateCatalogOptions(data.purchaseMode, false, data.variations);
    if (validation) return apiError(validation, 422);

    const slug = slugify(data.name);
    const existing = await prisma.product.findUnique({ where: { slug } });
    const finalSlug = existing ? `${slug}-${Date.now()}` : slug;
    const importSource = data.importSource ?? (data.blingId ? ProductImportSource.BLING : ProductImportSource.MANUAL);

    const product = await prisma.product.create({
      data: {
        name: data.name,
        slug: finalSlug,
        description: data.description,
        brand: data.brand || null,
        ean: data.ean || null,
        benefits: data.benefits || null,
        howToUse: data.howToUse || null,
        composition: data.composition || null,
        careInstructions: data.careInstructions || null,
        packageContents: data.packageContents || null,
        price: data.price,
        promotionalPrice: data.promotionalPrice,
        stock: data.stock,
        minStock: data.minStock,
        weight: data.weight,
        height: data.height,
        width: data.width,
        length: data.length,
        categoryId: data.categoryId,
        subcategoryId: data.subcategoryId || null,
        sku: data.sku || null,
        blingId: data.blingId || null,
        importSource,
        enrichmentStatus:
          data.enrichmentStatus ??
          (importSource === ProductImportSource.BLING
            ? ProductEnrichmentStatus.PENDING_RESEARCH
            : ProductEnrichmentStatus.NOT_REQUIRED),
        publicationStatus:
          data.publicationStatus ??
          (data.active ? ProductPublicationStatus.PUBLISHED : ProductPublicationStatus.IMPORTED),
        searchTags: data.searchTags ?? [],
        assortedColors: data.assortedColors,
        purchaseMode: data.purchaseMode,
        fixedColor: data.assortedColors ? null : data.fixedColor,
        importedAt: importSource === ProductImportSource.BLING ? new Date() : null,
        featured: data.featured,
        isNew: data.isNew,
        active: data.active,
        images: data.images.length
          ? {
              create: data.images.map((image, index) => ({
                url: image.url,
                alt: image.alt || data.name,
                order: image.order ?? index,
              })),
            }
          : undefined,
        variations: data.variations.length
          ? {
              create: data.variations.map((variation, i) => ({
                name: variation.name,
                value: variation.value,
                sku: variation.sku || null,
                imageUrl: variation.imageUrl || null,
                stock: variation.stock,
                priceModifier: variation.priceModifier,
                isDefault: variation.isDefault,
                order: variation.order ?? i,
                active: variation.active,
              })),
            }
          : undefined,
      },
      include: productInclude,
    });

    return apiSuccess(product, 201);
  } catch (e) {
    if (e instanceof z.ZodError) return apiError(e.issues[0].message, 422);
    return apiError("Erro ao criar produto.", 500);
  }
}
