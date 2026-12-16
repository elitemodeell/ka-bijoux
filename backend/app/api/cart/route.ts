import { canReadAdult, guardProduct, privateResponse, assertAdultPurchase, approvedAdultProduct } from "@/lib/adult-access";
import { isRestrictedProduct } from "@/lib/adult-policy";
import { privateAdultMedia } from "@/lib/adult-media";
export const dynamic = 'force-dynamic';
import { catalogCartPhoto, isOfficialCatalogPhoto, visibleCatalogPhotos } from "@/lib/catalog-photo";
import { catalogPurchaseBlocked, catalogReviewMessage } from "@/lib/catalog-purchase-mode";
import { NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/auth";
import { apiSuccess, apiError } from "@/lib/utils";
import { getValidPromotionalPrice } from "@/lib/store-rules";
import { buildProductIdentityFilters } from "@/lib/product-identity";
import { linkedCatalogOptionLabel } from "@/lib/linked-catalog-options";

const cartInclude = {
  items: {
    include: {
      product: {
        include: {
          images: { where: visibleCatalogPhotos, orderBy: [{ order: "asc" as const }, { id: "asc" as const }] },
          category: true,
          subcategory: true,
        },
      },
      variation: true,
    },
  },
};

function calculateCartTotals(cart: { items: Array<{ quantity: number; unitPrice: unknown }> }) {
  const subtotal = cart.items.reduce((sum, item) => {
    return sum + Number(item.unitPrice) * item.quantity;
  }, 0);
  return { subtotal, total: subtotal };
}

async function getOrCreateCart(customerId: string) {
  return prisma.cart.upsert({
    where: { customerId },
    create: { customerId },
    update: {},
    include: cartInclude,
  });
}

function serializeCart(cart: Prisma.CartGetPayload<{ include: typeof cartInclude }>) {
  const items = cart.items.map((item) => ({
    ...item,
    selectionLabel: item.variation ? null : linkedCatalogOptionLabel(item.productId, item.product.sku),
    selectedPhotoUrl: catalogCartPhoto(item.selectedPhotoUrl, item.product, item.variation),
    product: {
      ...item.product,
      images: item.product.images.filter(({ url }) => isOfficialCatalogPhoto(url, item.productId, item.product.sku)).slice(0, isRestrictedProduct(item.product)?undefined:1),
    },
    variation: item.variation ? {
      ...item.variation,
      imageUrl: item.variation.imageUrl && isOfficialCatalogPhoto(item.variation.imageUrl, item.productId, item.variation.sku, item.variation.id)
        ? item.variation.imageUrl : null,
      stock: item.product.sharedVariationStock ? item.product.stock : item.variation.stock,
    } : null,
  }));
  return { ...cart, items, ...calculateCartTotals(cart), itemCount: items.length };
}

// GET /api/cart
export async function GET(req: NextRequest) {
  try {
    const customer = await requireCustomer(req);
    const cart = await getOrCreateCart(customer.id);
    const allowed = await canReadAdult(req);
    const serialized = serializeCart(cart);
    const permitted = await Promise.all(serialized.items.map(async item => !isRestrictedProduct(item.product) || (allowed && await approvedAdultProduct(item.productId))));
    const visible = await Promise.all(serialized.items.filter((_, index) => permitted[index]).map(item => isRestrictedProduct(item.product) ? privateAdultMedia(item) : item));
    const restrictedItemCount = serialized.items.length - visible.length;
    return privateResponse(apiSuccess({ ...serialized, items: visible, ...calculateCartTotals({ items: visible }), itemCount: visible.length, restrictedItemCount }));
  } catch (e: unknown) {
    if (e instanceof Error && e.message === "Não autorizado") return apiError("Não autorizado.", 401);
    return apiError("Erro ao buscar carrinho.", 500);
  }
}

const addItemSchema = z.object({
  productId: z.string().min(1).max(200),
  variationId: z.string().min(1).max(200).optional(),
  quantity: z.number().int().min(1).default(1),
});

const mergeSchema = z.object({ items: z.array(addItemSchema.extend({ quantity: z.number().int().min(1).max(99) })).min(1).max(80) }).strict();

class CartMutationError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "CartMutationError";
  }
}

// POST /api/cart — Adicionar item de forma serializada por carrinho.
export async function POST(req: NextRequest) {
  try {
    const customer = await requireCustomer(req);
    const body: unknown = await req.json();
    const merge = typeof body === "object" && body !== null && "items" in body;
    const items = merge ? mergeSchema.parse(body).items : [addItemSchema.parse(body)];
    const cartRecord = await getOrCreateCart(customer.id);

    await prisma.$transaction(async (tx) => {
      // O lock da linha do carrinho fecha o read-then-create, inclusive quando
      // variationId é NULL (NULL não é protegido pelo @@unique do PostgreSQL).
      await tx.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "carts" WHERE "id" = ${cartRecord.id} FOR UPDATE
      `;

      for (const { productId, variationId, quantity } of items) {
        const include = { category: true, subcategory: true, variations: { where: { active: true } } } as const;
        let product = await tx.product.findFirst({
          where: { active: true, id: productId },
          include,
        });
        if (!product) {
          const candidates = await tx.product.findMany({
            where: { active: true, OR: buildProductIdentityFilters(productId) },
            include,
            take: 2,
          });
          if (candidates.length > 1) {
            throw new CartMutationError("Produto ambíguo. Remova o item e selecione novamente no catálogo.", 409);
          }
          product = candidates[0] ?? null;
        }
        if (!product) throw new CartMutationError("Produto não encontrado.", 404);
        if (await guardProduct(req, product)) throw new CartMutationError("Comprove sua maioridade para acessar este item.", 403);
        if (catalogPurchaseBlocked(product.purchaseMode, product.variations.length)) {
          throw new CartMutationError(catalogReviewMessage, 409);
        }
        const variation = product.variations.find((candidate) => candidate.id === variationId);
        if (variation && !variation.sku?.trim()) {
          throw new CartMutationError("Esta opção está temporariamente indisponível.", 409);
        }
        if (variationId && !variation) {
          throw new CartMutationError("Variação não encontrada ou indisponível.", 409);
        }
        if (!variationId && product.variations.length) {
          throw new CartMutationError("Selecione uma variação do produto.", 422);
        }
        const availableStock = product.sharedVariationStock ? product.stock : variation?.stock ?? product.stock;
        const regularPrice = Number(product.price);
        const basePrice = getValidPromotionalPrice(regularPrice, product.promotionalPrice?.toString()) ?? regularPrice;
        const unitPrice = basePrice + Number(variation?.priceModifier ?? 0);

        const matchingItems = await tx.cartItem.findMany({
          where: {
            cartId: cartRecord.id,
            productId: product.id,
            variationId: variationId ?? null,
            selectedPhotoUrl: null,
          },
          orderBy: { createdAt: "asc" },
        });
        const existingQuantity = matchingItems.reduce(
          (sum, item) => sum + item.quantity,
          0
        );
        const newQuantity = merge ? Math.max(existingQuantity, quantity) : existingQuantity + quantity;
        const otherOptions = await tx.cartItem.aggregate({
          where: {
            cartId: cartRecord.id, productId: product.id,
            variationId: product.sharedVariationStock ? undefined : variationId ?? null,
            id: { notIn: matchingItems.map((item) => item.id) },
          },
          _sum: { quantity: true },
        });
        if (availableStock < newQuantity + (otherOptions?._sum.quantity ?? 0)) {
          throw new CartMutationError("Estoque insuficiente.", 409);
        }

        if (matchingItems.length === 0) {
          await tx.cartItem.create({
            data: {
              cartId: cartRecord.id,
              productId: product.id,
              variationId: variationId ?? null,
              quantity: newQuantity,
              unitPrice,
            },
          });
          continue;
        }

        await tx.cartItem.update({
          where: { id: matchingItems[0].id },
          data: { quantity: newQuantity, unitPrice },
        });
        if (matchingItems.length > 1) {
          await tx.cartItem.deleteMany({
            where: { id: { in: matchingItems.slice(1).map((item) => item.id) } },
          });
        }
      }
    });

    const updatedCart = await prisma.cart.findUnique({
      where: { id: cartRecord.id },
      include: cartInclude,
    });
    if (!updatedCart) return apiError("Carrinho não encontrado.", 404);

    return GET(req);
  } catch (error: unknown) {
    if (error instanceof z.ZodError) return apiError(error.issues[0].message, 422);
    if (error instanceof CartMutationError) return apiError(error.message, error.status);
    if (error instanceof Error && error.message === "Não autorizado") {
      return apiError("Não autorizado.", 401);
    }
    console.error("Erro ao adicionar ao carrinho:", error);
    return apiError("Erro ao adicionar ao carrinho.", 500);
  }
}
// DELETE /api/cart — Limpar carrinho
export async function DELETE(req: NextRequest) {
  try {
    const customer = await requireCustomer(req);
    const cart = await prisma.cart.findUnique({ where: { customerId: customer.id } });
    if (cart) await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    return apiSuccess({ message: "Carrinho limpo." });
  } catch (e: unknown) {
    if (e instanceof Error && e.message === "Não autorizado") return apiError("Não autorizado.", 401);
    return apiError("Erro ao limpar carrinho.", 500);
  }
}
