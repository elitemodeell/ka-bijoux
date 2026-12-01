import { describe, expect, it } from "vitest";
import {
  catalogDisplayTitleNeedsDetails,
  formatCatalogDisplayTitle,
} from "@shared/product-display-title";

describe("formatCatalogDisplayTitle", () => {
  it("organiza caixa, siglas e volume sem inventar dados", () => {
    expect(formatCatalogDisplayTitle("CREME FACIAL DIURNO SIS MAKE-UP Q10 55ML"))
      .toBe("Creme Facial Diurno SIS Make-Up Q10 · 55 ml");
    expect(formatCatalogDisplayTitle("PERFUME LA BELLA 65ML"))
      .toBe("Perfume La Bella · 65 ml");
  });

  it("preserva detalhes confirmados e normaliza abreviações", () => {
    expect(formatCatalogDisplayTitle("CAPINHA P/ IPHONE 13 USB-C"))
      .toBe("Capinha para iPhone 13 USB-C");
  });

  it("sinaliza títulos genéricos para complemento posterior", () => {
    expect(catalogDisplayTitleNeedsDetails("PULSEIRA")).toBe(true);
    expect(catalogDisplayTitleNeedsDetails("Creme Facial Diurno SIS")).toBe(false);
  });
});
