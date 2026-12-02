import { after } from "next/server";

export function scheduleAdminNotificationDispatch() {
  if (process.env.ADMIN_NOTIFICATIONS_DELIVERY_ENABLED !== "true") return;
  try {
    after(async () => {
      try {
        const { processAdminNotificationQueue } = await import("@/lib/admin-notification-worker");
        await processAdminNotificationQueue();
      } catch { console.error("admin_notification_dispatch_failed"); }
    });
  } catch { console.error("admin_notification_dispatch_not_scheduled"); }
}
