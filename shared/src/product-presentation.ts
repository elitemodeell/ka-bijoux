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

export function catalogCardFacts(name: string, brand?: string | null) {
  const facts: string[] = [];
  // These phrases are already explicitly present in the source name.
  const patterns = [/\baço\s+inox(?:idável)?\b/i, /\bbanho\s+(?:dourado|prateado)\b/i,
    /\b(?:usb-c|bluetooth|127\s*v|220\s*v|uv400)\b/i, /\biphone\s+\d+(?:\s+pro)?(?:\s+max|\s+plus)?\b/i,
    /\b\d+(?:[.,]\d+)?\s*(?:ml|cm|mm|kg)\b/i, /\b(?:fechada|aberta)\b/i];
  for (const pattern of patterns) {
    const match = name.match(pattern)?.[0];
    if (match) facts.push(match);
  }
  if (brand?.trim() && !/^(?:gen[eé]rica?|n[aã]o informad[ao]|sem marca)$/i.test(brand.trim())) facts.push(brand.trim());
  return Array.from(new Set(facts)).slice(0, 2).join(" · ");
}

/** Split existing copy into readable paragraphs/bullets; never generate specifications. */
export function catalogDescriptionBlocks(value?: string | null) {
  if (!value?.trim()) return [];
  return value.replace(/<br\s*\/?\s*>/gi, "\n").replace(/<\/(?:p|li|div|h[1-6])>/gi, "\n")
    .replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
    .split(/\n+/).map((line) => line.trim()).filter(Boolean)
    .map((text) => ({ text: text.replace(/^[•*-]\s+/, ""), bullet: /^[•*-]\s+/.test(text) }));
}
