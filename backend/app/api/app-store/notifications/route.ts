import { appStoreHandler } from "@/lib/distribution-context";
import { GET as mobileGET, PATCH as mobilePATCH } from "@/app/api/mobile/notifications/route";
export const dynamic = "force-dynamic";
export const GET = appStoreHandler(mobileGET);
export const PATCH = appStoreHandler(mobilePATCH);
