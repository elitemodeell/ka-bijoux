const CONNECTORS = new Set(["a", "as", "com", "da", "das", "de", "do", "dos", "e", "em", "para", "por", "sem"]);

const CANONICAL_TOKENS = new Map<string, string>([
  ["bluetooth", "Bluetooth"],
  ["iphone", "iPhone"],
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
export function formatCatalogDisplayTitle(value: string) {
  const original = value.trim().replace(/\s+/g, " ");
  if (!original) return value;

  const sourceLetters = original.match(/\p{L}/gu) ?? [];
  const isUppercase = sourceLetters.length >= 4 && original === original.toLocaleUpperCase("pt-BR");

  let normalized = original
    .replace(/\bp\s*\/\s*/gi, "para ")
    .replace(/\b(\d+(?:[.,]\d+)?)\s*(ml|kg|g|cm|mm)\b/gi, (_, amount: string, unit: string) => `${amount} ${unit.toLocaleLowerCase("pt-BR")}`);

  if (isUppercase) normalized = normalized.split(" ").map(titleCaseToken).join(" ");

  normalized = normalized.replace(/\s+(\d+(?:[.,]\d+)?\s*(?:ml|kg|g|cm|mm))$/i, " · $1");
  return normalized.charAt(0).toLocaleUpperCase("pt-BR") + normalized.slice(1);
}

export function catalogDisplayTitleNeedsDetails(value: string) {
  const meaningful = value.trim().replace(/\s+/g, " ").split(" ")
    .filter((token) => !CONNECTORS.has(token.toLocaleLowerCase("pt-BR")));
  return meaningful.length < 3;
}
