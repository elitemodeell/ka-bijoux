// Translate references only. Neither representation is a public Storage URL.
export function mapAppStoreMedia(value: unknown, direction: "native" | "canonical"): any {
  if (typeof value === "string") {
    const from = direction === "native" ? "/api/adult/media/" : "/api/app-store/adult-media/";
    const to = direction === "native" ? "/api/app-store/adult-media/" : "/api/adult/media/";
    if (value.startsWith(from) && /^[A-Za-z0-9_~.-]+$/.test(value.slice(from.length))) return to + value.slice(from.length);
    return value;
  }
  if (Array.isArray(value)) return value.map(item => mapAppStoreMedia(item, direction));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, mapAppStoreMedia(item, direction)]));
  return value;
}
