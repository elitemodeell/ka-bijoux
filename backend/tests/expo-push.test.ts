import { beforeEach, describe, expect, it, vi } from "vitest";
import { sendPushNotification, sendPushNotificationTicket, getPushReceipts } from "@/lib/notifications";

const message = { to: "ExpoPushToken[test_device]", title: "Pedido", body: "Abra o aplicativo", data: { orderId: "order-1", customerId: "customer-1" } };
beforeEach(() => { vi.spyOn(console, "error").mockImplementation(() => {}); });

describe("Expo push transport", () => {
  it("uses the orders channel, expiry and correct order payload", async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ data: { status: "ok", id: "ticket-1" } }));
    vi.stubGlobal("fetch", fetch);
    expect(await sendPushNotification(message)).toBe("accepted");
    const [url, request] = fetch.mock.calls[0];
    expect(url).toBe("https://exp.host/--/api/v2/push/send");
    expect(JSON.parse(request.body)).toMatchObject({ channelId: "orders", priority: "high", ttl: 86400, data: message.data });
    expect(request.signal).toBeInstanceOf(AbortSignal);
  });
  it("recognizes an unregistered device", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ data: { status: "error", details: { error: "DeviceNotRegistered" } } })));
    expect(await sendPushNotification(message)).toBe("unregistered");
  });
  it("does not treat an APNs or FCM credential error as delivery", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ data: { status: "error", details: { error: "InvalidCredentials" } } })));
    expect(await sendPushNotification(message)).toBe("failed");
  });
  it("does not claim delivery on an HTTP error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 503 })));
    expect(await sendPushNotification(message)).toBe("failed");
  });
  it("rejects invalid tokens before making a request", async () => {
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    expect(await sendPushNotification({ ...message, to: "not-a-device" })).toBe("unregistered");
    expect(fetch).not.toHaveBeenCalled();
  });
  it("preserves the Expo ticket without claiming receipt on the phone", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ data: { status: "ok", id: "ticket-1" } })));
    expect(await sendPushNotificationTicket(message)).toEqual({ status: "accepted", ticketId: "ticket-1" });
  });
  it("does not automatically resend an ambiguous network timeout", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("timeout")));
    expect(await sendPushNotificationTicket(message)).toEqual({ status: "unknown", error: "transport_unknown" });
  });
  it("identifies explicit throttling as retryable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 429 })));
    expect(await sendPushNotificationTicket(message)).toEqual({ status: "retry", error: "http_429" });
  });
  it("retrieves provider receipts separately from send tickets", async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ data: { "ticket-1": { status: "error", details: { error: "InvalidCredentials" } } } }));
    vi.stubGlobal("fetch", fetch);
    expect(await getPushReceipts(["ticket-1"])).toHaveProperty("ticket-1.details.error", "InvalidCredentials");
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ ids: ["ticket-1"] });
  });
});
