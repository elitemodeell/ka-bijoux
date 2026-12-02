import { describe, expect, it } from "vitest";
import { catalogCardFacts, catalogDescriptionBlocks, catalogPriceParts } from "@shared/product-presentation";
import { formatCatalogDisplayTitle } from "@shared/product-display-title";

describe("apresentação comercial sem alteração do ERP", () => {
  it("organiza a capa pipe-delimited preservando os atributos em destaque", () => {
    const erp = "Silicone | iPhone 15 | Fechada | Verde Eucalipto";
    expect(formatCatalogDisplayTitle(erp)).toBe("Capa de Silicone para iPhone 15 – Verde Eucalipto");
    expect(catalogCardFacts(erp)).toBe("iPhone 15 · Fechada");
    expect(erp).toBe("Silicone | iPhone 15 | Fechada | Verde Eucalipto");
  });
  it("não inventa material, compatibilidade ou marca", () => {
    expect(catalogCardFacts("ANEL", "Não informada")).toBe("");
    expect(catalogCardFacts("ÓCULOS PREMIUM")).toBe("");
    expect(catalogCardFacts("CABO USB-C 127V")).toBe("USB-C");
  });
  it("formata milhares e centavos sem arredondar o valor comercial", () => {
    expect(catalogPriceParts(1234.9)).toMatchObject({ integer: "1.234", fraction: "90" });
    expect(catalogPriceParts(12)).toMatchObject({ integer: "12", fraction: "00" });
  });
  it("estrutura somente o texto cadastrado", () => {
    expect(catalogDescriptionBlocks("<p>Colar com dois pingentes.</p><p>• Material: aço inox</p>"))
      .toEqual([{ text: "Colar com dois pingentes.", bullet: false }, { text: "Material: aço inox", bullet: true }]);
    expect(catalogDescriptionBlocks(null)).toEqual([]);
  });
});
