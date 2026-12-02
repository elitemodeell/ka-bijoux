import { prisma } from "@/lib/prisma";
import { googlePlayReviewWhere } from "@/lib/google-play-distribution";

/** Two bounded aggregate reads per page, never one query per card. Optional only. */
export async function catalogCardMetrics(ids: string[], mobile = false) {
  if (!ids.length) return new Map<string, { rating: number; reviewCount: number; sold: number }>();
  try {
    const [reviews, sales] = await Promise.all([
      prisma.review.groupBy({
        by: ["productId"],
        where: mobile ? googlePlayReviewWhere({ productId: { in: ids } }) : { approved: true, productId: { in: ids } },
        _avg: { rating: true }, _count: { _all: true },
      }),
      prisma.orderItem.groupBy({
        by: ["productId"],
        where: { productId: { in: ids }, order: { payment: { status: "PAGO" }, status: { notIn: ["CANCELADO", "REEMBOLSADO", "REEMBOLSO_PENDENTE"] } } },
        _sum: { quantity: true },
      }),
    ]);
    return new Map(ids.map((id) => {
      const review = reviews.find((row) => row.productId === id);
      return [id, { rating: review?._avg.rating ?? 0, reviewCount: review?._count._all ?? 0, sold: sales.find((row) => row.productId === id)?._sum.quantity ?? 0 }];
    }));
  } catch {
    // A missing optional aggregate must not hide the catalog or fabricate social proof.
    return new Map<string, { rating: number; reviewCount: number; sold: number }>();
  }
}
