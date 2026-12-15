import { appStoreHandler } from "@/lib/distribution-context";
import { GET as mobileGET, POST as mobilePOST, DELETE as mobileDELETE } from "@/app/api/mobile/cart/route";
export const dynamic = "force-dynamic";
export const GET = appStoreHandler(mobileGET);
export const POST = appStoreHandler(mobilePOST);
export const DELETE = appStoreHandler(mobileDELETE);
