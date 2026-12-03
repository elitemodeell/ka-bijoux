import { createHash, timingSafeEqual } from "node:crypto";
import { processCustomerOrderPushQueue } from "@/lib/customer-order-push-worker";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function GET(request: Request) {
  const secret = process.env.ORDER_PUSH_CRON_SECRET;
  if (!secret || !timingSafeEqual(
    createHash("sha256").update(request.headers.get("authorization") ?? "").digest(),
    createHash("sha256").update(`Bearer ${secret}`).digest(),
  )) return new Response(null, { status: 401 });
  try {
    return Response.json(await processCustomerOrderPushQueue(), { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return new Response(null, { status: 503 });
  }
}
