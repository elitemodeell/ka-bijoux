import { isAdultCatalogProduct } from "./product-line";

export type AgeState = "UNVERIFIED" | "PENDING" | "VERIFIED" | "UNDERAGE" | "INCONCLUSIVE" | "EXPIRED" | "REVOKED";
export type AgeEvidence = { status: string; verifiedAt?: Date | null; validUntil?: Date | null; revokedAt?: Date | null };
export type CatalogSubject = {
  id?: string;
  name?: string | null; isAdult?: boolean | null; adult?: boolean; catalogLine?: string | null;
  contentClassification?: string | null;
  categorySlug?: string | null; subcategorySlug?: string | null;
  category?: { slug?: string | null; name?: string | null; contentClassification?: string | null } | null;
  subcategory?: { slug?: string | null; name?: string | null; contentClassification?: string | null } | null;
};

export function isRestrictedProduct(product: CatalogSubject): boolean {
  const restricted = new Set(["ADULT_PRODUCT", "SEXUALLY_EXPLICIT"]);
  return product.isAdult === true || product.adult === true || product.catalogLine === "adult" ||
    [product.contentClassification, product.category?.contentClassification, product.subcategory?.contentClassification]
      .some(value => value != null && restricted.has(value)) || isAdultCatalogProduct({
      name: product.name, categorySlug: product.category?.slug ?? product.categorySlug,
      categoryName: product.category?.name, subcategorySlug: product.subcategory?.slug ?? product.subcategorySlug,
      subcategoryName: product.subcategory?.name,
    });
}

export function ageState(evidence: AgeEvidence | null, now = new Date()): AgeState {
  if (!evidence) return "UNVERIFIED";
  if (evidence.revokedAt || evidence.status === "REVOKED") return "REVOKED";
  if (evidence.status !== "VERIFIED") return (["PENDING", "UNDERAGE", "INCONCLUSIVE", "EXPIRED"].includes(evidence.status) ? evidence.status : "UNVERIFIED") as AgeState;
  if (!evidence.verifiedAt || !Number.isFinite(evidence.verifiedAt.getTime()) || evidence.verifiedAt > now || !evidence.validUntil || !Number.isFinite(evidence.validUntil.getTime()) || evidence.validUntil <= now) return "EXPIRED";
  return "VERIFIED";
}

export function adultReleaseEnabled(env: NodeJS.ProcessEnv = process.env) {
  // No provider, migration or environment flag may independently open this catalogue.
  return env.ADULT_CATALOG_ENABLED === "true" && env.ADULT_MEDIA_PRIVATE_READY === "true";
}

export const neutralRestrictedItem = {
  productId: null, variationId: null, productName: "Item com acesso restrito", productImage: null,
  variationName: null, selectedPhotoUrl: null, restricted: true,
};
