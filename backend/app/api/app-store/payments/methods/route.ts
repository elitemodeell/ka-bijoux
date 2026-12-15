import { appStoreHandler } from "@/lib/distribution-context";
import { GET as mobileGET } from "@/app/api/mobile/payments/methods/route";
export const dynamic = "force-dynamic";
export const GET = appStoreHandler(mobileGET);
