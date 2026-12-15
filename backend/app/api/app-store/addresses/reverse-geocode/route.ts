import { appStoreHandler } from "@/lib/distribution-context";
import { GET as mobileGET } from "@/app/api/mobile/addresses/reverse-geocode/route";
export const dynamic = "force-dynamic";
export const GET = appStoreHandler(mobileGET);
