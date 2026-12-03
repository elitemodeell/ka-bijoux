import { timingSafeEqual, createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import { processAdminNotificationQueue } from "@/lib/admin-notification-worker";
import { notificationResponse } from "@/lib/admin-notification-auth";
import { processCustomerOrderPushQueue } from "@/lib/customer-order-push-worker";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !timingSafeEqual(createHash("sha256").update(request.headers.get("authorization") ?? "").digest(), createHash("sha256").update(`Bearer ${secret}`).digest())) return new Response(null, { status: 401 });
  try {
    const [admin, customer] = await Promise.allSettled([processAdminNotificationQueue(4), processCustomerOrderPushQueue()]);
    if (admin.status === "rejected" || customer.status === "rejected") return new Response(null, { status: 503 });
    return notificationResponse({ ...admin.value, customer: customer.value });
  }
  catch { return new Response(null, { status: 503 }); }
}
