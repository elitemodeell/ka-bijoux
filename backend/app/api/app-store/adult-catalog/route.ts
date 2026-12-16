import { NextRequest } from "next/server";
import { appStoreHandler, hasReviewedAppStoreAccess, reviewedAppStoreCustomerId } from "@/lib/distribution-context";
import { freshCatalogResponse } from '@/lib/fresh-catalog-cache';
import { GET as products } from "@/app/api/mobile/products/route";
import { adultDenied } from "@/lib/adult-access";

export const dynamic = "force-dynamic";
export const GET = appStoreHandler(async (req: NextRequest) => {
  if (!hasReviewedAppStoreAccess()) return adultDenied();
  const url = new URL(req.url);
  url.searchParams.set("reviewedAdult", "true");
  // Existing bounded pagination/commerce serialization, not a web catalogue.
  const request = new NextRequest(url, { headers: req.headers });
  // Identity and current proof were checked above. Cached private JSON is
  // isolated by owner and invalidated by current product/category revision.
  return freshCatalogResponse(request, () => products(request), undefined, `adult:${reviewedAppStoreCustomerId()}`);
});
