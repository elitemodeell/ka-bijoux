import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/instagram/stories/route";

const directStoryUrl = "https://www.instagram.com/stories/kabijoux_/3812345678901234567/";

describe("active Instagram Story endpoint", () => {
  beforeEach(() => {
    vi.stubEnv("META_SYSTEM_USER_ACCESS_TOKEN", "unit-test-token-not-a-real-credential");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("returns the newest direct Story permalink without placing the token in the URL", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const requestUrl = new URL(String(input));
      expect(requestUrl.pathname).toBe("/v27.0/17841408604488101/stories");
      expect(requestUrl.searchParams.has("access_token")).toBe(false);
      expect(new Headers(init?.headers).get("Authorization")).toBe(
        "Bearer unit-test-token-not-a-real-credential",
      );
      return Response.json({
        data: [
          { permalink: "https://www.instagram.com/stories/kabijoux_/3812345678901234566/", timestamp: "2026-11-29T15:00:00+0000" },
          { permalink: directStoryUrl, timestamp: "2026-11-29T16:00:00+0000" },
          { permalink: "https://instagram.com/p/not-a-story/", timestamp: "2026-11-29T17:00:00+0000" },
        ],
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const response = await GET();
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toContain("s-maxage=45");
    expect(payload.data).toEqual({ url: directStoryUrl, source: "active_story" });
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("falls back to the official Stories page when no valid active permalink is returned", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ data: [{ permalink: "https://instagram.com/p/not-a-story/" }] })));

    const response = await GET();
    const payload = await response.json();

    expect(payload.data).toEqual({
      url: "https://www.instagram.com/stories/kabijoux_/",
      source: "profile_fallback",
    });
  });

  it("keeps the official fallback available if Meta is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("unavailable", { status: 503 })));

    const response = await GET();
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.data.url).toBe("https://www.instagram.com/stories/kabijoux_/" );
    expect(payload.data.source).toBe("profile_fallback");
  });
});
