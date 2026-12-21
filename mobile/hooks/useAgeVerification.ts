import { useCallback, useRef, useState } from "react";
import { AppState } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { useFocusEffect } from "expo-router";
import { useAuthStore } from "@/stores/authStore";
import { ageVerificationApi } from "@/services/api";
import { requestReviewedAppStoreCatalog } from "@/services/api";
import { needsAgeVerification, normalizeServerAgeStatus, type ServerAgeStatus } from "@/lib/age-assurance";
import { logAgeFailure } from "@/lib/age-status-request";
import { AGE_APP_RETURN, trustedDiditUrl } from "@/lib/didit-verification";
import { tryAutomaticAge } from "@/lib/automatic-age";

export function useAgeVerification() {
  const owner = useAuthStore(state => state.customer?.id ?? null);
  const token = useAuthStore(state => state.token);
  const restoring = useAuthStore(state => state.isLoading);
  const [result, setResult] = useState<{ owner: string; token: string | null; status: ServerAgeStatus | null; failed: boolean; busy: boolean } | null>(null);
  const sequence = useRef(0);
  const controller = useRef<AbortController | null>(null);
  const browsing = useRef(false);
  const focused = useRef(false);
  const nativeAttempted = useRef<string | null>(null);
  const nativeMinor = useRef<string | null>(null);
  const latestCheck = useRef<((attemptVerification?: boolean) => Promise<void>) | null>(null);
  const check = useCallback(async (attemptVerification = false) => {
    if (!owner || restoring || browsing.current) return;
    controller.current?.abort();
    const request = ++sequence.current;
    const cancellation = new AbortController();
    controller.current = cancellation;
    setResult({ owner, token, status: null, failed: false, busy: true });
    const isCurrent = () => !cancellation.signal.aborted && sequence.current === request && useAuthStore.getState().customer?.id === owner && useAuthStore.getState().token === token;
    let status: ServerAgeStatus | null = null;
    try {
      const response = await ageVerificationApi.status(cancellation.signal);
      if (!isCurrent()) return;
      status = normalizeServerAgeStatus(response.data?.data);
      const accountKey = `${owner}:${token}`;
      if (needsAgeVerification(status) && nativeAttempted.current !== accountKey) {
        nativeAttempted.current = accountKey;
        const nativeResult = await tryAutomaticAge(owner, cancellation.signal);
        if (!isCurrent()) return;
        if (nativeResult === "VERIFIED") {
          const fresh = await ageVerificationApi.status(cancellation.signal);
          if (!isCurrent()) return;
          status = normalizeServerAgeStatus(fresh.data?.data);
        } else if (nativeResult === "UNDERAGE") nativeMinor.current = accountKey;
      }
      if (nativeMinor.current === accountKey && needsAgeVerification(status)) {
        status = { ...status, state: "UNDERAGE" };
      }
      if (attemptVerification && (needsAgeVerification(status) || status.state === "PENDING")) {
        if (!status.available) throw Error("AGE_PROVIDER_UNAVAILABLE");
        const started = await ageVerificationApi.start(cancellation.signal);
        if (!isCurrent()) return;
        const destination = started.data?.data?.verificationUrl;
        if (destination) {
          const trusted = trustedDiditUrl(destination);
          browsing.current = true;
          try { await WebBrowser.openAuthSessionAsync(trusted, AGE_APP_RETURN, { preferEphemeralSession: true }); }
          finally {
            browsing.current = false;
            // A session/account change while Safari was open must restart the
            // check for the current owner, without applying the old response.
            if (!isCurrent() && focused.current) void latestCheck.current?.();
          }
          // Success, cancellation and forged callback parameters all require
          // a fresh server decision; no callback contents are read or stored.
        }
        if (!isCurrent()) return;
        const fresh = await ageVerificationApi.status(cancellation.signal);
        if (!isCurrent()) return;
        status = normalizeServerAgeStatus(fresh.data?.data);
      }
      requestReviewedAppStoreCatalog?.(status?.authenticated === true && (status.state === "VERIFIED" || status.state === "REVIEW_DEMO"));
      setResult({ owner, token, status, failed: false, busy: false });
    } catch (error) {
      if (!isCurrent()) return;
      const httpStatus = (error as { response?: { status?: number } })?.response?.status;
      logAgeFailure(error instanceof Error && error.message === "AGE_PROVIDER_UNAVAILABLE" ? "AGE_PROVIDER_UNAVAILABLE" : "AGE_STATUS_FAILED", httpStatus);
      requestReviewedAppStoreCatalog?.(false);
      setResult({ owner, token, status, failed: true, busy: false });
    }
  }, [owner, token, restoring]);
  latestCheck.current = check;
  useFocusEffect(useCallback(() => {
    focused.current = true;
    void check();
    const listener = AppState.addEventListener("change", state => { if (state === "active" && !browsing.current) void check(); });
    return () => { focused.current = false; ++sequence.current; controller.current?.abort(); listener.remove(); };
  }, [check]));
  const current = owner && result?.owner === owner && result.token === token ? result : null;
  return { owner, status: current?.status ?? null, failed: current?.failed ?? false, loading: restoring || Boolean(owner && (!current || current.busy)), check };
}
