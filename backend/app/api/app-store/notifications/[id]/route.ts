import { appStoreHandler } from "@/lib/distribution-context";
import { PATCH as mobilePATCH } from "@/app/api/mobile/notifications/[id]/route";
export const dynamic = "force-dynamic";
export const PATCH = appStoreHandler(mobilePATCH);
