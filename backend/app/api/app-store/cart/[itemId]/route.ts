import { appStoreHandler } from "@/lib/distribution-context";
import { PATCH as mobilePATCH, DELETE as mobileDELETE } from "@/app/api/mobile/cart/[itemId]/route";
export const dynamic = "force-dynamic";
export const PATCH = appStoreHandler(mobilePATCH);
export const DELETE = appStoreHandler(mobileDELETE);
