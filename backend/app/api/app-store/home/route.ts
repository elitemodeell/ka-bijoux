import { appStoreCatalogHandler } from "@/lib/fresh-catalog-cache";
import { GET as mobileGET } from "@/app/api/mobile/home/route";
import { NextRequest } from "next/server";
export const dynamic = "force-dynamic";
export const preferredRegion = "gru1";
const publicHome = appStoreCatalogHandler(mobileGET);
export const GET = (request: NextRequest) => {
  const headers = new Headers(request.headers);
  headers.delete('x-ka-reviewed-catalog'); headers.delete('authorization');
  return publicHome(new NextRequest(request.url, { headers }));
};
