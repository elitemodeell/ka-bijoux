import { beforeEach, expect, it, vi } from "vitest";
const worker = vi.hoisted(() => vi.fn());
vi.mock("@/lib/customer-order-push-worker", () => ({ processCustomerOrderPushQueue: worker }));
import { GET } from "@/app/api/cron/customer-order-push/route";
beforeEach(() => { vi.stubEnv("ORDER_PUSH_CRON_SECRET", "worker-only-secret"); worker.mockReset(); });
it("does not run or expose the queue without the dedicated scheduler credential", async () => {
  expect((await GET(new Request("https://example.test/api/cron/customer-order-push"))).status).toBe(401);
  expect((await GET(new Request("https://example.test/api/cron/customer-order-push", { headers: { Authorization: "Bearer wrong" } }))).status).toBe(401);
  expect(worker).not.toHaveBeenCalled();
});
it("runs the existing queue once and forbids caching its result", async () => {
  worker.mockResolvedValue({ enabled: true, processed: 0, receipts: 0 });
  const response = await GET(new Request("https://example.test/api/cron/customer-order-push", { headers: { Authorization: "Bearer worker-only-secret" } }));
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(worker).toHaveBeenCalledTimes(1);
});
