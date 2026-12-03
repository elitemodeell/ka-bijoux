import { beforeEach, describe, expect, it, vi } from "vitest";
import { sendPushNotification } from "@/lib/notifications";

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
});
