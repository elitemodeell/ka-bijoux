import { describe, expect, it } from "vitest";
import { catalogCardFacts, catalogDescriptionBlocks, catalogPriceParts, catalogFeatureItems } from "@shared/product-presentation";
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
    expect(catalogCardFacts("CABO USB-C 127V")).toBe("127 V · USB-C");
    expect(catalogFeatureItems("100 LEDS MULTIFUNÇÕES 127V", "KA Bijoux")).toEqual(["100 LEDs", "127 V"]);
    expect(catalogFeatureItems("ANEL", "KA Bijoux")).toEqual([]);
    expect(catalogFeatureItems("ANEL", "Não informada no Bling")).toEqual([]);
  });
  it("formata milhares e centavos sem arredondar o valor comercial", () => {
    expect(catalogPriceParts(1234.9)).toMatchObject({ integer: "1.234", fraction: "90" });
    expect(catalogPriceParts(12)).toMatchObject({ integer: "12", fraction: "00" });
  });
  it("aplica o título natalino aprovado somente à identidade correspondente", () => {
    expect(formatCatalogDisplayTitle("100 LEDS Multifunções 127 V", "ka-lot004-16719684453")).toBe("Luzes de Natal multifunções");
    expect(formatCatalogDisplayTitle("100 LEDS Multifunções 127 V", "outro-sku")).not.toContain("Natal");
  });
  it("estrutura somente o texto cadastrado", () => {
    expect(catalogDescriptionBlocks("<p>Colar com dois pingentes.</p><p>• Material: aço inox</p>"))
      .toEqual([{ text: "Colar com dois pingentes.", bullet: false }, { text: "Material: aço inox", bullet: true }]);
    expect(catalogDescriptionBlocks(null)).toEqual([]);
  });
});
