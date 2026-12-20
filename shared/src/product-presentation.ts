/** Lightweight, deterministic presentation of confirmed catalog data. No inferred claims. */
const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export function catalogPriceParts(value: number) {
  // Hermes on iOS supports format(), but not NumberFormat.formatToParts().
  // Split the already rounded BRL text so card rendering works on both platforms.
  const full = brl.format(value);
  const [integer, fraction = "00"] = full.replace(/[^\d,.-]/g, "").split(",");
  return {
    full,
    integer,
    fraction,
  };
}

export function catalogFeatureItems(name: string, brand?: string | null) {
  const facts: string[] = [];
  // These phrases are already explicitly present in the source name.
  const patterns = [/\b\d+\s*leds?\b/i, /\b(?:127|220)\s*v\b/i,
    /\baço\s+inox(?:idável)?\b/i, /\bbanho\s+(?:dourado|prateado)\b/i,
    /\b(?:usb-c|bluetooth|uv400)\b/i, /\biphone\s+\d+(?:\s+pro)?(?:\s+max|\s+plus)?\b/i,
    /\b\d+(?:[.,]\d+)?\s*(?:ml|cm|mm|kg)\b/i, /\b(?:fechada|aberta)\b/i];
  for (const pattern of patterns) {
    const match = name.match(pattern)?.[0];
    if (match) facts.push(match.replace(/(\d)\s*(leds?)/i, '$1 LEDs').replace(/(127|220)\s*v/i, '$1 V'));
  }
  if (brand?.trim() && !/\b(?:bling|sku)\b|^(?:ka bijoux|gen[eé]rica?|n[aã]o informad[ao].*|sem marca)$/i.test(brand.trim())) facts.push(brand.trim());
  return Array.from(new Set(facts)).slice(0, 2);
}

export function catalogCardFacts(name: string, brand?: string | null) {
  return catalogFeatureItems(name, brand).join(' · ');
}

/** Split existing copy into readable paragraphs/bullets; never generate specifications. */
export function catalogDescriptionBlocks(value?: string | null) {
  if (!value?.trim()) return [];
  return value.replace(/<br\s*\/?\s*>/gi, "\n").replace(/<\/(?:p|li|div|h[1-6])>/gi, "\n")
    .replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
    .split(/\n+/).map((line) => line.trim()).filter(Boolean)
    .map((text) => ({ text: text.replace(/^[•*-]\s+/, ""), bullet: /^[•*-]\s+/.test(text) }));
}
