import { appStoreCatalogHandler } from "@/lib/fresh-catalog-cache";
import { GET as mobileGET } from "@/app/api/mobile/products/[id]/route";
export const dynamic = "force-dynamic";
export const preferredRegion = "gru1";
export const GET = appStoreCatalogHandler(mobileGET);
