import { NextRequest } from "next/server";
import { appStoreHandler, hasReviewedAppStoreAccess } from "@/lib/distribution-context";
import { GET as products } from "@/app/api/mobile/products/route";
import { adultDenied } from "@/lib/adult-access";

export const dynamic = "force-dynamic";
export const GET = appStoreHandler(async (req: NextRequest) => {
  if (!hasReviewedAppStoreAccess()) return adultDenied();
  const url = new URL(req.url);
  url.searchParams.set("reviewedAdult", "true");
  // Existing bounded pagination/commerce serialization, not a web catalogue.
  return products(new NextRequest(url, { headers: req.headers }));
});
