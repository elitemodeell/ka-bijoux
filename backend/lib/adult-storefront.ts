import type { Prisma } from "@prisma/client";

// Documentary proof and global flags do not replace commercial/policy review.
// Reuse the existing products, channels and categories; never manufacture stock.
export function adultWebProductWhere(): Prisma.ProductWhereInput {
  const category = {
    active: true,
    policyReviewStatus: "APPROVED" as const,
    distributionChannels: { has: "WEB_FULL" as const },
  };
  return {
    active: true,
    publicationStatus: "PUBLISHED",
    policyReviewStatus: "APPROVED",
    distributionChannels: { has: "WEB_FULL" },
    contentClassification: { in: ["ADULT_PRODUCT", "SEXUALLY_EXPLICIT"] },
    price: { gt: 0 },
    stock: { gt: 0 },
    category: { is: category },
    OR: [{ subcategoryId: null }, { subcategory: { is: category } }],
  };
}
