import { appStoreHandler } from "@/lib/distribution-context";
import { POST as mobilePOST } from "@/app/api/mobile/shipping/calculate/route";
export const dynamic = "force-dynamic";
export const POST = appStoreHandler(mobilePOST);
