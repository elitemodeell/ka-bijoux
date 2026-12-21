// Only an internal, known screen may be resumed after authentication.
export function authReturnPath(value: unknown): "/acesso-18" | "/(tabs)/carrinho" | "/(tabs)" | "/favoritos" | "/(tabs)/perfil" {
  if (value === "/acesso-18") return value;
  if (value === "/(tabs)/carrinho") return value;
  if (value === "/favoritos" || value === "/(tabs)/perfil") return value;
  return "/(tabs)";
}

export type CommerceReturn = { mode: "add" | "buy"; productId: string; quantity: number; variationId?: string };

export function commerceReturnPath(selection: CommerceReturn) {
  const query = new URLSearchParams({ mode: selection.mode, productId: selection.productId, quantity: String(selection.quantity) });
  if (selection.variationId) query.set("variationId", selection.variationId);
  return `/commerce-return?${query.toString()}`;
}

export function parseCommerceReturn(value: unknown): CommerceReturn | null {
  if (typeof value !== "string" || !value.startsWith("/commerce-return?") || value.length > 600) return null;
  const query = new URLSearchParams(value.slice("/commerce-return?".length));
  if ([...query.keys()].some((key) => !["mode", "productId", "quantity", "variationId"].includes(key))) return null;
  if ([...query.keys()].some((key) => query.getAll(key).length !== 1)) return null;
  const mode = query.get("mode");
  const productId = query.get("productId") ?? "";
  const variationId = query.get("variationId") ?? undefined;
  const quantity = Number(query.get("quantity"));
  if ((mode !== "add" && mode !== "buy") || !/^[A-Za-z0-9_-]{1,200}$/.test(productId) ||
    (variationId && !/^[A-Za-z0-9_-]{1,200}$/.test(variationId)) ||
    !Number.isInteger(quantity) || quantity < 1 || quantity > 99) return null;
  return { mode, productId, quantity, variationId };
}

export function authEntryRoute(pathname: "/(auth)/entrada" | "/(auth)/login" | "/(auth)/cadastro", value: unknown) {
  const returnTo = parseCommerceReturn(value) ? value as string : authReturnPath(value);
  return { pathname, params: returnTo === "/(tabs)" ? {} : { returnTo } };
}
