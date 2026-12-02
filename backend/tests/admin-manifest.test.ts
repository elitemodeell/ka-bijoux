import { describe, expect, it } from "vitest";
import { GET } from "@/app/admin/manifest.webmanifest/route";

describe("administrative PWA manifest", () => {
  it("serves an installable admin scope independently of the shop manifest", async () => {
    const response = GET();
    expect(response.headers.get("Content-Type")).toBe("application/manifest+json");
    const manifest = await response.json();
    expect(manifest).toMatchObject({ id: "/admin", scope: "/admin/", display: "standalone", start_url: "/admin/dashboard" });
    expect(manifest.icons[0]).toMatchObject({ sizes: "512x512", type: "image/png" });
  });
});
