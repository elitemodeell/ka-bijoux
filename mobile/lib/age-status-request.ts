// The existing status endpoint returns HTTP 200 even for an expired bearer.
// Probe the authenticated profile once so the shared 401 interceptor can renew
// the session. Never use a cached customer/profile as evidence of age.
export async function requestAgeStatus<T extends { data?: { data?: { authenticated?: unknown } } }>(
  readStatus: () => Promise<T>,
  hasStoredToken: () => Promise<boolean>,
  reconcileSession: () => Promise<unknown>,
): Promise<T> {
  const response = await readStatus();
  if (response.data?.data?.authenticated !== false || !await hasStoredToken()) return response;
  await reconcileSession();
  return readStatus();
}

export type AgeDiagnostic = "AGE_PROVIDER_UNAVAILABLE" | "AGE_NATIVE_METHOD_NOT_CONFIGURED" | "AGE_STATUS_FAILED";
export function logAgeFailure(code: AgeDiagnostic, httpStatus?: number) {
  // Fixed codes only: no account IDs, URLs, provider payloads or error messages.
  console.warn("[age-diagnostic]", { code, ...(Number.isInteger(httpStatus) ? { httpStatus } : {}) });
}
