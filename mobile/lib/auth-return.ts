// Only an internal, known screen may be resumed after authentication.
export function authReturnPath(value: unknown): "/acesso-18" | "/(tabs)" {
  return value === "/acesso-18" ? "/acesso-18" : "/(tabs)";
}

export function authEntryRoute(pathname: "/(auth)/entrada" | "/(auth)/login" | "/(auth)/cadastro", value: unknown) {
  return { pathname, params: authReturnPath(value) === "/acesso-18" ? { returnTo: "/acesso-18" } : {} };
}
