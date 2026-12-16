// Memory only: no AsyncStorage, files, age proof or cross-session replay.
type Entry = { body: any; etag?: string; expiresAt: number };
const entries = new Map<string, Entry>();
let identity = '', epoch = 0;
let purgeImages: (() => void) | undefined;
export function registerPrivateImagePurge(purge: () => void) { purgeImages = purge; }
export function clearPrivateCatalog() { entries.clear(); identity = ''; epoch++; purgeImages?.(); }
export const privateMediaEpoch = () => epoch;
export function privateCatalogKey(owner: string, token: string, query: string) {
  const current = `${owner}:${token}`;
  if (identity !== current) { clearPrivateCatalog(); identity = current; }
  return query;
}
export function readPrivateCatalog(key: string) {
  const item = entries.get(key);
  return item && item.expiresAt > Date.now() ? item : null;
}
export function storePrivateCatalog(key: string, body: unknown, etag?: string) {
  if (entries.size >= 12) entries.delete(entries.keys().next().value!);
  entries.set(key, { body, etag, expiresAt: Date.now() + 30_000 });
}
