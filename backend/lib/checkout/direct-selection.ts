import { isRestrictedProduct } from "@/lib/adult-policy";
import { hasReviewedAppStoreAccess } from "@/lib/distribution-context";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { catalogCartPhoto, visibleCatalogPhotos } from "@/lib/catalog-photo";
import { googlePlayProductWhere } from "@/lib/google-play-distribution";
import { CheckoutError, priceCart } from "./domain";
import { approvedAdultGalleryUrls } from '@/lib/adult-gallery-approval';

export const directSelectionSchema = z.object({
  productId: z.string().min(1).max(200),
  variationId: z.string().min(1).max(200).optional(),
  selectedPhotoUrl: z.string().min(1).max(4096).optional(),
  quantity: z.number().int().min(1).max(99),
}).strict();

export type DirectSelection = z.infer<typeof directSelectionSchema>;

export async function readDirectSelection(db: Pick<Prisma.TransactionClient, "product" | '$queryRaw'>, selection: DirectSelection, distribution: "WEB_FULL" | "GOOGLE_PLAY" | "APP_STORE" = "GOOGLE_PLAY") {
  const product = await db.product.findFirst({
    where: distribution === "WEB_FULL" ? { id: selection.productId, active: true } : googlePlayProductWhere({ id: selection.productId }),
    include: {
      images: { where: visibleCatalogPhotos, orderBy: [{ order: "asc" }, { id: "asc" }] },
      variations: { where: { active: true } },
      category: true,
      subcategory: true,
      _count: { select: { variations: { where: { active: true } } } },
    },
  });
  if (!product) throw new CheckoutError("Produto indisponível.", 404, "CATALOG_ITEM_UNAVAILABLE");
  if (distribution !== "WEB_FULL" && isRestrictedProduct(product) && !hasReviewedAppStoreAccess()) throw new CheckoutError("Produto indisponível.", 404, "CATALOG_ITEM_UNAVAILABLE");
  if(isRestrictedProduct(product)) {
    const approved=await approvedAdultGalleryUrls([product.id],db);
    product.images=product.images.filter(image=>approved.has(image.url));
  }
  const variation = product.variations.find(({ id }) => id === selection.variationId) ?? null;
  const photo = catalogCartPhoto(selection.selectedPhotoUrl, product, variation);
  if (selection.selectedPhotoUrl && !photo) {
    throw new CheckoutError("Selecione novamente a foto desta opção.", 422, "CATALOG_PHOTO_CHANGED");
  }
  if (!photo) {
    throw new CheckoutError("Este produto aguarda uma fotografia oficial compatível.", 409, "CATALOG_PHOTO_REQUIRED");
  }
  const item = {
    id: "direct-selection",
    productId: product.id,
    variationId: selection.variationId ?? null,
    selectedPhotoUrl: photo,
    quantity: selection.quantity,
    product,
    variation,
  };
  const [priced] = priceCart([item]);
  return { ...item, unitPrice: priced.unitPriceCents / 100 };
}
