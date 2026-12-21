export const AGE_APP_RETURN = "com.kabijoux.app://acesso-18";

// Open only the hosted verifier, never a catalogue or a client-supplied URL.
export function trustedDiditUrl(value: unknown): string {
  if (typeof value !== "string") throw Error("AGE_PROVIDER_URL_INVALID");
  const url = new URL(value);
  if (url.origin !== "https://verify.didit.me" || url.username || url.password || url.search || url.hash || !/^\/(?:pt(?:-BR)?\/)?session\/(?:[A-Za-z0-9_-]{12}|[0-9a-f-]{36})\/?$/i.test(url.pathname)) throw Error("AGE_PROVIDER_URL_INVALID");
  return url.href;
}
