import { after } from "next/server";

export function scheduleCustomerOrderPushDispatch() {
  try {
    after(async () => {
      try {
        const { processCustomerOrderPushQueue } = await import("@/lib/customer-order-push-worker");
        await processCustomerOrderPushQueue();
      } catch { console.error("customer_order_push_dispatch_failed"); }
    });
  } catch { console.error("customer_order_push_not_scheduled"); }
}
