import { findBlingProductForSource } from "@/lib/bling-catalog";
import { isOfficialCatalogPhoto } from "@/lib/catalog-photo";
import caseRelease from "@/data/verified-bling-case-release.json";

type SaleCandidate = {
  id: string;
  sku?: string | null;
  blingId?: string | null;
  slug?: string | null;
  name?: string | null;
  price: unknown;
  promotionalPrice?: unknown;
  stock?: unknown;
  sharedVariationStock?: boolean;
  purchaseReviewRequired?: boolean;
  requiresOptionSelection?: boolean;
  image?: string | null;
  images?: Array<{ url: string; alt?: string | null }>;
  variations?: Array<{
    id: string;
    sku?: string | null;
    name: string;
    value: string;
    imageUrl?: string | null;
    stock: unknown;
    priceModifier?: unknown;
    isDefault?: boolean;
    order?: number;
  }>;
};

type SaleReadyData<T extends SaleCandidate> = {
  stock: number;
  image: string;
  variations: NonNullable<T["variations"]>;
};

const SKU_PATTERN = /^310400\d{7}$/;
const verifiedCaseFamilies = new Map(caseRelease.map((family) => [family.id, family]));

function verifiedCaseFamily(candidate: SaleCandidate) {
  const family = verifiedCaseFamilies.get(candidate.id);
  return family?.blingId === candidate.blingId ? family : undefined;
}

function verifiedVariant(candidate: SaleCandidate, variant: NonNullable<SaleCandidate["variations"]>[number]) {
  const family = verifiedCaseFamily(candidate);
  if (family) {
    return family.options.find((option) =>
      option.id === variant.id && option.sku === variant.sku && option.photo === variant.imageUrl
    );
  }
  return confirmedBlingProduct(variant.sku);
}

function cents(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number * 100) : null;
}

function confirmedBlingProduct(sku: string | null | undefined, blingId?: string | null, slug?: string | null, name?: string | null) {
  if (!sku || !SKU_PATTERN.test(sku)) return null;
  const product = findBlingProductForSource({ sku, blingId, slug, name });
  if (!product || product.sku !== sku || !product.active || product.stock <= 0) return null;
  return product;
}

export function variationsShareSkuInventory(
  sharedVariationStock: boolean | undefined,
  variations: ReadonlyArray<{ sku?: string | null }>,
) {
  const sharedSku = variations[0]?.sku;
  return Boolean(sharedVariationStock && sharedSku && variations.every(({ sku }) => sku === sharedSku));
}

/**
 * Keeps every active child SKU that still exists commercially in Bling available
 * to the selector. Out-of-stock and photo-pending options remain visible but
 * cannot be purchased; only the sale-ready subset is returned by saleReadyProduct.
 */
export function catalogVariantsForSelection<T extends SaleCandidate>(candidate: T) {
  const basePrice = Number(candidate.promotionalPrice && Number(candidate.promotionalPrice) < Number(candidate.price)
    ? candidate.promotionalPrice
    : candidate.price);
  if (!Number.isFinite(basePrice)) return [];
  const family = verifiedCaseFamily(candidate);
  const sharedSkuInventory = variationsShareSkuInventory(candidate.sharedVariationStock, candidate.variations ?? []);

  return (candidate.variations ?? []).flatMap((variant) => {
    const sku = variant.sku?.trim();
    if (!sku || !SKU_PATTERN.test(sku)) return [];
    const bling = family ? verifiedVariant(candidate, variant) : findBlingProductForSource({ sku });
    if (!bling || bling.sku !== sku || ("active" in bling && !bling.active) || !Number.isFinite(Number(bling.price))) return [];
    if (family && cents(basePrice + Number(variant.priceModifier ?? 0)) !== cents(bling.price)) return [];
    const stock = Math.min(
      Math.max(0, Number(sharedSkuInventory ? candidate.stock : variant.stock) || 0),
      Math.max(0, Number(bling.stock) || 0),
    );
    const imageUrl = variant.imageUrl && isOfficialCatalogPhoto(variant.imageUrl, candidate.id, sku, variant.id)
      ? variant.imageUrl
      : null;
    return [{
      ...variant,
      stock,
      imageUrl,
      priceModifier: Number(bling.price) - basePrice,
      available: stock > 0 && Boolean(imageUrl),
    }];
  });
}

export function saleReadyProduct<T extends SaleCandidate>(candidate: T): SaleReadyData<T> | null {
  const family = verifiedCaseFamily(candidate);
  if (candidate.purchaseReviewRequired || (!family && (!candidate.sku || !SKU_PATTERN.test(candidate.sku)))) return null;

  const images = (candidate.images ?? []).filter(({ url }) =>
    isOfficialCatalogPhoto(url, candidate.id, candidate.sku),
  );
  if (images.length === 0) return null;
  const basePrice = Number(candidate.price);
  const promotionalPrice = Number(candidate.promotionalPrice ?? 0);
  if (!Number.isFinite(basePrice) || (promotionalPrice > 0 && promotionalPrice < basePrice)) return null;

  const variants = candidate.variations ?? [];
  if ((family || candidate.requiresOptionSelection) && variants.length === 0) return null;
  if (variants.length > 0) {
    const eligibleVariants: NonNullable<SaleCandidate["variations"]> = [];
    const sharedSkuInventory = variationsShareSkuInventory(candidate.sharedVariationStock, variants);
    for (const variant of variants) {
      const bling = verifiedVariant(candidate, variant);
      if (!bling || !variant.imageUrl ||
          !isOfficialCatalogPhoto(variant.imageUrl, candidate.id, variant.sku, variant.id)) continue;
      const variantPrice = basePrice + Number(variant.priceModifier ?? 0);
      if (cents(variantPrice) !== cents(bling.price)) continue;
      const localStock = Number(sharedSkuInventory ? candidate.stock : variant.stock);
      const sellableStock = Math.min(Math.max(0, Number.isFinite(localStock) ? localStock : 0), Math.max(0, bling.stock));
      if (sellableStock <= 0) continue;
      eligibleVariants.push({ ...variant, stock: sellableStock } as NonNullable<T["variations"]>[number]);
    }
    if (eligibleVariants.length === 0) return null;
    return {
      stock: Math.max(...eligibleVariants.map(({ stock }) => Number(stock))),
      image: images[0].url,
      variations: eligibleVariants as NonNullable<T["variations"]>,
    };
  }

  const bling = confirmedBlingProduct(candidate.sku, candidate.blingId, candidate.slug, candidate.name);
  if (!bling || cents(basePrice) !== cents(bling.price)) return null;
  const localStock = Number(candidate.stock);
  const stock = Math.min(Math.max(0, Number.isFinite(localStock) ? localStock : 0), Math.max(0, bling.stock));
  if (stock <= 0) return null;

  return { stock, image: images[0].url, variations: [] as NonNullable<T["variations"]> };
}
