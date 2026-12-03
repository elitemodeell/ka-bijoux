const CONNECTORS = new Set(["a", "as", "com", "da", "das", "de", "do", "dos", "e", "em", "para", "por", "sem"]);

const CANONICAL_TOKENS = new Map<string, string>([
  ["bluetooth", "Bluetooth"],
  ["iphone", "iPhone"],
  ["ip", "iPhone"],
  ["pro", "Pro"],
  ["max", "Max"],
  ["plus", "Plus"],
  ["relogio", "Relógio"],
  ["oculos", "Óculos"],
  ["pelicula", "Película"],
  ["plastico", "Plástico"],
  ["led", "LED"],
  ["make-up", "Make-Up"],
  ["cm", "cm"],
  ["g", "g"],
  ["kg", "kg"],
  ["ml", "ml"],
  ["mm", "mm"],
  ["q10", "Q10"],
  ["sis", "SIS"],
  ["type-c", "Type-C"],
  ["usb", "USB"],
  ["usb-c", "USB-C"],
  ["wifi", "Wi-Fi"],
  ["wi-fi", "Wi-Fi"],
]);

function titleCaseToken(token: string, index: number) {
  const match = token.match(/^([^\p{L}\p{N}]*)([\p{L}\p{N}][\p{L}\p{N}+-]*)([^\p{L}\p{N}]*)$/u);
  if (!match) return token;
  const [, prefix, core, suffix] = match;
  const lower = core.toLocaleLowerCase("pt-BR");
  const canonical = CANONICAL_TOKENS.get(lower);
  if (canonical) return `${prefix}${canonical}${suffix}`;
  if (index > 0 && CONNECTORS.has(lower)) return `${prefix}${lower}${suffix}`;
  return `${prefix}${lower.charAt(0).toLocaleUpperCase("pt-BR")}${lower.slice(1)}${suffix}`;
}

/** Uses only information present in the official product name. */
export function formatCatalogDisplayTitle(value: string, productId?: string): string {
  const original = value.trim().replace(/\s+/g, " ");
  if (!original) return value;
  // Approved commercial title for this exact catalog identity, not for arbitrary LED products.
  if ((productId === "ka-lot004-16719684453" || productId === "3104000010950") && /^100 leds multifunções 127\s*v$/i.test(original)) return "Luzes de Natal multifunções";

  // Presentation only: never replace the ERP name, SKU or option identity.
  const parts = original.split(/\s*\|\s*/).filter(Boolean);
  if (parts.length > 1) {
    const phone = parts.find((part) => /^iphone\s+\d/i.test(part));
    const silicone = parts.find((part) => /^silicone$/i.test(part));
    if (phone && silicone) {
      const extras = parts.filter((part) => part !== phone && part !== silicone);
      const color = extras.filter((part) => !/^(?:fechada|aberta)$/i.test(part));
      return `Capa de Silicone para ${formatCatalogDisplayTitle(phone)}${color.length ? ` – ${color.map((part) => formatCatalogDisplayTitle(part)).join(" · ")}` : ""}`;
    }
    return parts.map((part) => formatCatalogDisplayTitle(part)).join(" · ");
  }

  const sourceLetters = original.match(/\p{L}/gu) ?? [];
  const isUppercase = sourceLetters.length >= 4 && original === original.toLocaleUpperCase("pt-BR");

  let normalized = original
    .replace(/^(?:case|capinha)\s+(?=(?:ip(?:hone)?\s|galaxy\s|samsung\s))/i, "Capa para ")
    .replace(/\bp\s*\/\s*/gi, "para ")
    .replace(/\bc\s*\/\s*/gi, "com ")
    .replace(/\b(\d+(?:[.,]\d+)?)\s*(ml|kg|g|cm|mm)\b/gi, (_, amount: string, unit: string) => `${amount} ${unit.toLocaleLowerCase("pt-BR")}`);

  if (isUppercase) normalized = normalized.split(" ").map(titleCaseToken).join(" ");

  normalized = normalized.replace(/\s+(\d+(?:[.,]\d+)?\s*(?:ml|kg|g|cm|mm))$/i, " · $1");
  if (/^iphone\b/i.test(normalized)) return normalized.replace(/^iphone/i, "iPhone");
  return normalized.charAt(0).toLocaleUpperCase("pt-BR") + normalized.slice(1);
}

export function catalogDisplayTitleNeedsDetails(value: string) {
  const meaningful = value.trim().replace(/\s+/g, " ").split(" ")
    .filter((token) => !CONNECTORS.has(token.toLocaleLowerCase("pt-BR")));
  return meaningful.length < 3;
}
