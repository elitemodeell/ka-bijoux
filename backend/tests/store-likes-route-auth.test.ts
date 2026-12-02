import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  getCustomerFromRequest: vi.fn(),
  rateLimit: vi.fn(),
  setStoreLike: vi.fn(),
  storeLikeState: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ getCustomerFromRequest: mocks.getCustomerFromRequest }));
vi.mock("@/lib/ratelimit", () => ({
  RATE_LIMITS: { storeLike: {}, storeLikeIp: {} },
  rateLimit: mocks.rateLimit,
}));
vi.mock("@/lib/store-likes", () => ({
  setStoreLike: mocks.setStoreLike,
  storeLikeState: mocks.storeLikeState,
}));

import { GET, POST } from "@/app/api/store-likes/route";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.rateLimit.mockResolvedValue(null);
  mocks.storeLikeState.mockResolvedValue({ count: 8, liked: false });
  mocks.setStoreLike.mockResolvedValue({ count: 9, liked: true });
});

describe("proteção da API de amor pela KA", () => {
  it("permite leitura pública do contador sem atribuir curtida anônima", async () => {
    mocks.getCustomerFromRequest.mockResolvedValue(null);

    const response = await GET(new NextRequest("http://localhost/api/store-likes"));

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ data: { count: 8, liked: false } });
    expect(mocks.storeLikeState).toHaveBeenCalledWith(null);
  });

  it("rejeita mutação anônima mesmo quando um identificador legado é enviado", async () => {
    mocks.getCustomerFromRequest.mockResolvedValue(null);
    const request = new NextRequest("http://localhost/api/store-likes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visitorId: "4e93cc1c-76a0-4ae7-9bc1-9b40522c716b", liked: true }),
    });

    const response = await POST(request);

    expect(response.status).toBe(401);
    expect(mocks.setStoreLike).not.toHaveBeenCalled();
  });

  it("aceita o payload legado somente para uma conta autenticada e ignora o visitante", async () => {
    mocks.getCustomerFromRequest.mockResolvedValue({ id: "customer-1", email: "cliente@ka.test", name: "Cliente" });
    const request = new NextRequest("http://localhost/api/store-likes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visitorId: "4e93cc1c-76a0-4ae7-9bc1-9b40522c716b", liked: true }),
    });

    const response = await POST(request);

    expect(response.status).toBe(200);
    expect(mocks.setStoreLike).toHaveBeenCalledWith("customer-1", true);
  });
});
