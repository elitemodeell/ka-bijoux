import { appStoreHandler } from "@/lib/distribution-context";
import { DELETE as mobileDELETE } from "@/app/api/mobile/favorites/[id]/route";
export const dynamic = "force-dynamic";
export const DELETE = appStoreHandler(mobileDELETE);
