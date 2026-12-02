import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("fallback da fotografia oficial", () => {
  it("reutiliza a mesma URL oficial somente após erro do otimizador", () => {
    const source = readFileSync(new URL("../components/loja/ProductVariantImage.tsx", import.meta.url), "utf8");
    expect(source).toContain("originalFallback === src");
    expect(source).toContain('process.env.NODE_ENV === "development" || useOriginal');
    expect(source).toContain('process.env.NODE_ENV !== "development" && !useOriginal');
    expect(source).toContain("setOriginalFallback(src)");
    expect(source).toContain("onError?.(event)");
    expect(source).toContain("src={src}");
  });
});
