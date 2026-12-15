import { appStoreHandler } from "@/lib/distribution-context";
import { GET as mobileGET, POST as mobilePOST } from "@/app/api/mobile/products/[id]/reviews/route";
export const dynamic = "force-dynamic";
export const GET = appStoreHandler(mobileGET);
export const POST = appStoreHandler(mobilePOST);
