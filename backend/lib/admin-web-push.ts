import webpush from "web-push";
import { createHash } from "node:crypto";
import { LEGAL_IDENTITY } from "@/lib/legal-identity";

export function validPushEndpoint(endpoint: string) {
  try {
    const url = new URL(endpoint);
    return url.protocol === "https:" && !url.username && !url.password && !url.port && (
      ["fcm.googleapis.com", "updates.push.services.mozilla.com", "push.services.mozilla.com", "web.push.apple.com"].includes(url.hostname) || url.hostname.endsWith(".push.apple.com") || url.hostname.endsWith(".notify.windows.com")
    );
  } catch { return false; }
}

export function pushConfigured() { return Boolean(process.env.ADMIN_WEB_PUSH_PUBLIC_KEY && process.env.ADMIN_WEB_PUSH_PRIVATE_KEY); }

export async function sendAdminWebPush(subscription: {endpoint: string; p256dh: string; auth: string}, notificationId: string) {
  if (!validPushEndpoint(subscription.endpoint)) throw new Error("invalid_push_endpoint");
  if (!pushConfigured()) throw new Error("push_not_configured");
  // No sales/PII in the push payload. The worker fetches data using the current session.
  return webpush.sendNotification({ endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } }, JSON.stringify({ id: notificationId }), {
    TTL: 300, timeout: 8000, topic: createHash("sha256").update(notificationId).digest("base64url").slice(0, 32),
    vapidDetails: { subject: `mailto:${LEGAL_IDENTITY.email}`, publicKey: process.env.ADMIN_WEB_PUSH_PUBLIC_KEY!, privateKey: process.env.ADMIN_WEB_PUSH_PRIVATE_KEY! },
  });
}
