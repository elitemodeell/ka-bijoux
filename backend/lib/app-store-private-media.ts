// Translate references only. Neither representation is a public Storage URL.
export function mapAppStoreMedia(value: unknown, direction: "native" | "canonical", channel:"APP_STORE"|"GOOGLE_PLAY"="APP_STORE"): any {
  const nativePrefix=channel==='APP_STORE'?'/api/app-store/adult-media/':'/api/mobile/adult-media/';
  if (typeof value === "string") {
    const from = direction === "native" ? "/api/adult/media/" : nativePrefix;
    const to = direction === "native" ? nativePrefix : "/api/adult/media/";
    if (value.startsWith(from) && /^[A-Za-z0-9_~.-]+$/.test(value.slice(from.length))) return to + value.slice(from.length);
    return value;
  }
  if (Array.isArray(value)) return value.map(item => mapAppStoreMedia(item, direction, channel));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, mapAppStoreMedia(item, direction, channel)]));
  return value;
}
