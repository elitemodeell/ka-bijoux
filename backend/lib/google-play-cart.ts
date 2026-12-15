import { isRestrictedProduct } from "./adult-policy";
import { hasReviewedAppStoreAccess } from "./distribution-context";
import { Prisma, PrismaClient } from "@prisma/client";
import { catalogCartPhoto, isOfficialCatalogPhoto, visibleCatalogPhotos } from "@/lib/catalog-photo";
import { prisma } from "@/lib/prisma";
import { linkedCatalogOptionLabel } from "@/lib/linked-catalog-options";
import {
  googlePlayProductWhere,
  isGooglePlayEligibleRecord,
} from "@/lib/google-play-distribution";

type Db = PrismaClient | Prisma.TransactionClient;

export const googlePlayCartInclude = Prisma.validator<Prisma.CartInclude>()({
  items: {
    where: { product: { is: googlePlayProductWhere() } },
    include: {
      product: {
        include: {
          images: { where: visibleCatalogPhotos, orderBy: [{ order: "asc" }, { id: "asc" }] },
        },
      },
      variation: true,
    },
    orderBy: { createdAt: "asc" },
  },
});

export async function sanitizeGooglePlayCart(
  customerId: string,
  db: Db = prisma
) {
  const cart = await db.cart.upsert({
    where: { customerId },
    update: {},
    create: { customerId },
    select: { id: true },
  });

  const currentItems = await db.cartItem.findMany({
    where: { cartId: cart.id },
    select: {
      id: true,
      product: {
        select: {
          publicationStatus: true,
          purchaseMode: true,
          name: true,
          subcategory: true,
          appStoreStatus: true,
          active: true,
          distributionChannels: true,
          playStoreStatus: true,
          contentClassification: true,
          policyReviewStatus: true,
          category: {
            select: {
              slug: true,
              appStoreStatus: true,
              active: true,
              distributionChannels: true,
              playStoreStatus: true,
              contentClassification: true,
              policyReviewStatus: true,
            },
          },
        },
      },
    },
  });

  const blockedIds = currentItems
    .filter(
      (item) =>
        !isGooglePlayEligibleRecord(item.product) ||
        !isGooglePlayEligibleRecord(item.product.category)
    )
    .map((item) => item.id);


  const safeCart = await db.cart.findUniqueOrThrow({
    where: { id: cart.id },
    // Resolve policy inside this request; the exported legacy include is static.
    include: { ...googlePlayCartInclude, items: { ...googlePlayCartInclude.items, where: { product: { is: googlePlayProductWhere() } } } },
  });

  return {
    ...safeCart,
    items: safeCart.items.filter(item => !isRestrictedProduct(item.product) || hasReviewedAppStoreAccess()).map((item) => ({
      ...item,
      selectionLabel: item.variation ? null : linkedCatalogOptionLabel(item.productId, item.product.sku),
      selectedPhotoUrl: catalogCartPhoto(item.selectedPhotoUrl, item.product, item.variation),
      unitPrice: Number(item.unitPrice),
      product: {
        ...item.product,
        images: item.product.images.filter(({ url }) => isOfficialCatalogPhoto(url, item.productId, item.product.sku)),
        price: Number(item.product.price),
        promotionalPrice: item.product.promotionalPrice
          ? Number(item.product.promotionalPrice)
          : null,
      },
      variation: item.variation
        ? {
            ...item.variation,
            imageUrl: item.variation.imageUrl && isOfficialCatalogPhoto(item.variation.imageUrl, item.product.id, item.variation.sku, item.variation.id)
              ? item.variation.imageUrl : null,
            stock: item.product.sharedVariationStock ? item.product.stock : item.variation.stock,
            priceModifier: Number(item.variation.priceModifier),
          }
        : null,
    })),
    removedItemCount: 0,
    restrictedItemCount: blockedIds.length,
  };
}

export function googlePlayCartTotals(
  cart: Awaited<ReturnType<typeof sanitizeGooglePlayCart>>
) {
  const subtotal = cart.items.reduce(
    (sum, item) => sum + item.quantity * Number(item.unitPrice),
    0
  );
  return {
    subtotal,
    total: subtotal,
    itemCount: cart.items.length,
  };
}
