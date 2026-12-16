import { mobileDistribution, hasReviewedNativeAccess } from "./distribution-context";
import { isRestrictedProduct } from "./adult-policy";
import {
  ContentClassification,
  DistributionChannel,
  PlayStoreStatus,
  PolicyReviewStatus,
  Prisma,
} from "@prisma/client";
import type { NextRequest } from "next/server";
import { toPublicOrder } from "@/lib/checkout/public-order";

export const GOOGLE_PLAY_ALLOWED_CLASSIFICATIONS = [
  ContentClassification.GENERAL,
  ContentClassification.LINGERIE_NEUTRAL,
] as const;

export const GOOGLE_PLAY_NEUTRAL_ITEM_NAME = "Item adquirido em outro canal";
export const GOOGLE_PLAY_BLOCKED_CATEGORY_SLUGS = ["sex-shop", "lingerie"] as const;

const INTERNAL_PLAY_POLICY_FIELDS = new Set([
  "distributionChannels",
  "appStoreStatus",
  "playStoreStatus",
  "playStoreReviewedAt",
  "playStoreReviewedBy",
  "playStoreReviewNotes",
  "contentClassification",
  "policyReviewStatus",
  "policyReviewedAt",
  "policyReviewedBy",
  "policyReviewNotes",
]);

export function toGooglePlayPublicData<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map(toGooglePlayPublicData) as T;
  }
  if (!value || typeof value !== "object") return value;
  if (Object.getPrototypeOf(value) !== Object.prototype) return value;

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .filter(([key]) => !INTERNAL_PLAY_POLICY_FIELDS.has(key))
      .map(([key, nested]) => [key, toGooglePlayPublicData(nested)])
  ) as T;
}

type PolicyRecord = {
  id?: string;
  publicationStatus?: string;
  purchaseMode?: string | null;
  name?: string | null;
  category?: PolicyRecord | null;
  subcategory?: PolicyRecord | null;
  slug?: string | null;
  appStoreStatus?: PlayStoreStatus;
  active?: boolean;
  isActive?: boolean;
  distributionChannels?: DistributionChannel[];
  playStoreStatus?: PlayStoreStatus;
  contentClassification?: ContentClassification;
  policyReviewStatus?: PolicyReviewStatus;
};

export function isGooglePlayMobilePath(pathname: string) {
  return pathname === "/api/mobile" || pathname.startsWith("/api/mobile/");
}

export function isGooglePlayMobileRequest(req: Pick<NextRequest, "nextUrl">) {
  return isGooglePlayMobilePath(req.nextUrl.pathname) || req.nextUrl.pathname === "/api/app-store" || req.nextUrl.pathname.startsWith("/api/app-store/");
}

export function isGooglePlayEligibleRecord(record: PolicyRecord | null | undefined) {
  if (!record) return false;
  if (record.active === false || record.isActive === false) return false;
  const channel = mobileDistribution();
  const reviewed = hasReviewedNativeAccess();
  const restricted = isRestrictedProduct(record) || record.slug === "sex-shop" || record.slug?.startsWith("sex-shop-");
  if (restricted && (!reviewed || record.contentClassification !== ContentClassification.ADULT_PRODUCT)) return false;
  if (restricted && record.category && (record.publicationStatus !== "PUBLISHED" || record.purchaseMode === "REVIEW")) return false;
  if (record.category && !isGooglePlayEligibleRecord(record.category)) return false;
  if (channel === "APP_STORE" && record.subcategory && !isGooglePlayEligibleRecord(record.subcategory)) return false;
  const allowed = [...GOOGLE_PLAY_ALLOWED_CLASSIFICATIONS, ...(reviewed ? [ContentClassification.ADULT_PRODUCT] : [])] as readonly string[];
  if (channel === "APP_STORE" && (!record.contentClassification || !allowed.includes(record.contentClassification) || record.policyReviewStatus !== PolicyReviewStatus.APPROVED)) return false;
  return record.distributionChannels?.includes(channel as DistributionChannel) === true &&
    (channel === "APP_STORE" ? record.appStoreStatus : record.playStoreStatus) === PlayStoreStatus.PLAY_ALLOWED;
}

function mobilePolicyWhere() {
  if (mobileDistribution() === "APP_STORE") return {
    distributionChannels: { has: DistributionChannel.APP_STORE }, appStoreStatus: PlayStoreStatus.PLAY_ALLOWED,
    contentClassification: { in: [...GOOGLE_PLAY_ALLOWED_CLASSIFICATIONS, ...(hasReviewedNativeAccess() ? [ContentClassification.ADULT_PRODUCT] : [])] }, policyReviewStatus: PolicyReviewStatus.APPROVED,
  };
  return { distributionChannels: { has: DistributionChannel.GOOGLE_PLAY }, playStoreStatus: PlayStoreStatus.PLAY_ALLOWED,
    ...(hasReviewedNativeAccess()?{policyReviewStatus:PolicyReviewStatus.APPROVED,contentClassification:{in:[...GOOGLE_PLAY_ALLOWED_CLASSIFICATIONS,ContentClassification.ADULT_PRODUCT]}}:{contentClassification: { notIn: [ContentClassification.ADULT_PRODUCT, ContentClassification.SEXUALLY_EXPLICIT] }}),
  };
}

export function googlePlayCategoryWhere(
  extra?: Prisma.CategoryWhereInput
): Prisma.CategoryWhereInput {
  const policy: Prisma.CategoryWhereInput = {
    active: true,
    ...(!hasReviewedNativeAccess() ? { slug: { notIn: [...GOOGLE_PLAY_BLOCKED_CATEGORY_SLUGS] } } : {}),
    ...mobilePolicyWhere(),
  };
  return extra ? { AND: [policy, extra] } : policy;
}

export function googlePlayProductWhere(
  extra?: Prisma.ProductWhereInput
): Prisma.ProductWhereInput {
  const policy: Prisma.ProductWhereInput = {
    active: true,
    ...mobilePolicyWhere(),
    category: { is: googlePlayCategoryWhere() },
    ...(hasReviewedNativeAccess() ? { AND: [{ OR: [
      { contentClassification: { in: [...GOOGLE_PLAY_ALLOWED_CLASSIFICATIONS] }, category: { is: { slug: { notIn: [...GOOGLE_PLAY_BLOCKED_CATEGORY_SLUGS] }, contentClassification: { in: [...GOOGLE_PLAY_ALLOWED_CLASSIFICATIONS] } } }, OR: [{ subcategoryId: null }, { subcategory: { is: { contentClassification: { in: [...GOOGLE_PLAY_ALLOWED_CLASSIFICATIONS] } } } }] },
      { contentClassification: ContentClassification.ADULT_PRODUCT, publicationStatus: "PUBLISHED", OR: [{ purchaseMode: null }, { purchaseMode: { not: "REVIEW" } }], price: { gt: 0 }, stock: { gt: 0 } },
    ] }] } : {}),
    ...(mobileDistribution() === "APP_STORE" || hasReviewedNativeAccess() ? { OR: [
      { subcategoryId: null }, { subcategory: { is: googlePlayCategoryWhere() } },
    ] } : {}),
  };
  return extra ? { AND: [policy, extra] } : policy;
}

export function googlePlayCouponWhere(
  extra?: Prisma.CouponWhereInput
): Prisma.CouponWhereInput {
  const policy: Prisma.CouponWhereInput = {
    active: true,
    ...mobilePolicyWhere(),
  };
  return extra ? { AND: [policy, extra] } : policy;
}

export function googlePlayStoryGroupWhere(
  extra?: Prisma.StoryGroupWhereInput
): Prisma.StoryGroupWhereInput {
  const policy: Prisma.StoryGroupWhereInput = {
    isActive: true,
    ...mobilePolicyWhere(),
  };
  return extra ? { AND: [policy, extra] } : policy;
}

export function googlePlayStoryItemWhere(
  extra?: Prisma.StoryItemWhereInput
): Prisma.StoryItemWhereInput {
  const policy: Prisma.StoryItemWhereInput = {
    isActive: true,
    ...mobilePolicyWhere(),
  };
  return extra ? { AND: [policy, extra] } : policy;
}

export function googlePlayNotificationWhere(
  extra?: Prisma.NotificationWhereInput
): Prisma.NotificationWhereInput {
  const policy: Prisma.NotificationWhereInput = {
    ...mobilePolicyWhere(),
  };
  return extra ? { AND: [policy, extra] } : policy;
}

export function googlePlayReviewWhere(
  extra?: Prisma.ReviewWhereInput
): Prisma.ReviewWhereInput {
  const policy: Prisma.ReviewWhereInput = {
    approved: true,
    ...mobilePolicyWhere(),
    product: { is: googlePlayProductWhere() },
  };
  return extra ? { AND: [policy, extra] } : policy;
}

type OrderWithPolicyItems = {
  items?: Array<{
    id?: unknown;
    productId?: unknown;
    variationId?: unknown;
    productName?: unknown;
    productImage?: unknown;
    variationName?: unknown;
    quantity?: unknown;
    unitPrice?: unknown;
    totalPrice?: unknown;
    product?: PolicyRecord | null;
    [key: string]: unknown;
  }>;
  [key: string]: unknown;
};

export function toGooglePlayPublicOrder(order: OrderWithPolicyItems) {
  const safe = toPublicOrder(order) as OrderWithPolicyItems;
  const sourceItems = Array.isArray(order.items) ? order.items : [];
  const safeItems = Array.isArray(safe.items) ? safe.items : [];

  return {
    ...safe,
    items: safeItems.map((item, index) => {
      if (isGooglePlayEligibleRecord(sourceItems[index]?.product)) {
        const { product: _internalPolicyProduct, ...publicItem } = item;
        return toGooglePlayPublicData(publicItem);
      }
      return {
        id: item.id,
        productId: null,
        variationId: null,
        productName: GOOGLE_PLAY_NEUTRAL_ITEM_NAME,
        productImage: null,
        variationName: null,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice,
        externalChannelItem: true,
      };
    }),
  };
}

export function googlePlayReviewApprovalData(reviewer: string, notes: string) {
  return {
    distributionChannels: [
      DistributionChannel.WEB_FULL,
      DistributionChannel.GOOGLE_PLAY,
      DistributionChannel.ADMIN,
    ],
    playStoreStatus: PlayStoreStatus.PLAY_ALLOWED,
    playStoreReviewedAt: new Date(),
    playStoreReviewedBy: reviewer,
    playStoreReviewNotes: notes,
    policyReviewStatus: PolicyReviewStatus.APPROVED,
    policyReviewedAt: new Date(),
    policyReviewedBy: reviewer,
    policyReviewNotes: notes,
  };
}
