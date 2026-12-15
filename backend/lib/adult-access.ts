import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "./prisma";
import type { CustomerPayload } from "./auth";
import { adultReleaseEnabled, ageState, isRestrictedProduct, type CatalogSubject } from "./adult-policy";
import { adultWebProductWhere } from "./adult-storefront";
import { hasReviewedAppStoreAccess, reviewedAppStoreCustomerId } from "./distribution-context";

export const ADULT_SESSION_COOKIE = "ka-adult-session";
export const hashSecret = (value: string) => createHash("sha256").update(value).digest("hex");
export function privateResponse<T extends NextResponse>(response: T): T {
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("Vary", "Cookie, Authorization");
  response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  return response;
}

export async function adultCustomer(req: NextRequest): Promise<CustomerPayload | null> {
  if (req.headers.has("authorization")) return (await import("./auth")).getCustomerFromRequest(req);
  const token = req.cookies.get(ADULT_SESSION_COOKIE)?.value;
  if (!token || token.length > 200) return null;
  try {
    const session = await prisma.adultWebSession.findUnique({ where: { tokenHash: hashSecret(token) }, include: { customer: { select: { id: true, email: true, name: true, active: true } } } });
    return session && session.expiresAt > new Date() && session.customer.active ? session.customer : null;
  } catch { return null; } // A migration not yet applied never grants access.
}

export async function hasAdultEvidence(customerId: string): Promise<boolean> {
  try {
    const evidence = await prisma.ageVerification.findUnique({ where: { customerId } });
    return ageState(evidence) === "VERIFIED";
  } catch { return false; }
}

export async function canReadAdult(req: NextRequest) {
  if (hasReviewedAppStoreAccess()) return true; // identity/evidence checked by the server request wrapper
  if (!adultReleaseEnabled()) return false;
  const customer = await adultCustomer(req);
  return Boolean(customer && await hasAdultEvidence(customer.id));
}

export function adultDenied(status = 403) {
  return privateResponse(NextResponse.json({ error: "Acesso restrito a contas com maioridade comprovada.", code: "ADULT_ACCESS_REQUIRED" }, { status }));
}

export async function guardProduct(req: NextRequest, product: CatalogSubject) {
  if (!isRestrictedProduct(product)) return null;
  return await canReadAdult(req) && await approvedAdultProduct(product.id) ? null : adultDenied();
}

// Recheck current product/category approval at each access boundary. Neither a
// valid age proof nor an old cart can authorize a withdrawn/pending product.
export async function approvedAdultProduct(id?: string | null): Promise<boolean> {
  if (!id) return false;
  try {
    if (hasReviewedAppStoreAccess()) {
      const { googlePlayProductWhere } = await import("./google-play-distribution");
      return Boolean(await prisma.product.findFirst({ where: googlePlayProductWhere({ id, contentClassification: "ADULT_PRODUCT", publicationStatus: "PUBLISHED", policyReviewStatus: "APPROVED" }), select: { id: true } }));
    }
    return Boolean(await prisma.product.findFirst({ where: { AND: [{ id }, adultWebProductWhere()] }, select: { id: true } }));
  } catch { return false; }
}

export async function assertAdultPurchase(customerId: string, products: CatalogSubject[]) {
  if (!products.some(isRestrictedProduct)) return;
  const native = hasReviewedAppStoreAccess() && reviewedAppStoreCustomerId() === customerId;
  if ((!native && !adultReleaseEnabled()) || !await hasAdultEvidence(customerId)) {
    const { CheckoutError } = await import("./checkout/domain");
    throw new CheckoutError("Comprove sua maioridade para acessar este item.", 403, "ADULT_ACCESS_REQUIRED");
  }
  for (const product of products.filter(isRestrictedProduct)) {
    if (!await approvedAdultProduct(product.id)) {
      const { CheckoutError } = await import("./checkout/domain");
      throw new CheckoutError("Este item está indisponível para compra.", 403, "CATALOG_ITEM_UNAVAILABLE");
    }
  }
}

export function generalCatalogWhere() {
  return { AND: [
    { contentClassification: { notIn: ["ADULT_PRODUCT", "SEXUALLY_EXPLICIT"] } },
    { category: { is: { slug: { not: "sex-shop" }, contentClassification: { notIn: ["ADULT_PRODUCT", "SEXUALLY_EXPLICIT"] } } } },
    { OR: [{ subcategoryId: null }, { subcategory: { is: { slug: { not: { startsWith: "sex-shop-" } }, contentClassification: { notIn: ["ADULT_PRODUCT", "SEXUALLY_EXPLICIT"] } } } }] },
  ] } as import("@prisma/client").Prisma.ProductWhereInput;
}
