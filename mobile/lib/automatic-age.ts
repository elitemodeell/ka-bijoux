import { Platform } from "react-native";
import * as Application from "expo-application";
import * as AppIntegrity from "@expo/app-integrity";
import { ageVerificationApi } from "@/services/api";
import { requestNativeAgeSignal } from "./platform-age-signal";
import { platformAgeRequestHash } from "./platform-age-binding";

const PLAY_PROJECT_NUMBER = "709670728787";

/** A positive result still requires a fresh server decision. Missing signals fall back to Didit. */
export async function tryAutomaticAge(owner: string, signal?: AbortSignal): Promise<"VERIFIED" | "UNDERAGE" | "FALLBACK"> {
  if (Platform.OS === "android" && Number(Application.nativeBuildVersion) < 21) return "FALLBACK";
  if (Platform.OS === "ios" && Number(Application.nativeBuildVersion) < 63) return "FALLBACK";
  if (Platform.OS !== "android" && Platform.OS !== "ios") return "FALLBACK";
  try {
    const claim = await requestNativeAgeSignal();
    if (signal?.aborted || !claim || claim.platform !== Platform.OS) return "FALLBACK";
    if (claim.upperBound != null && claim.upperBound < 18) return "UNDERAGE";
    if (claim.platform === "android" && (claim.sharing !== "SHARED" || claim.source !== "TIER_D" || claim.lowerBound == null || claim.lowerBound < 18)) return "FALLBACK";
    if (claim.platform === "ios" && (claim.declaration !== "confirmed" || claim.lowerBound == null || claim.lowerBound < 18 || !AppIntegrity.isSupported)) return "FALLBACK";
    const challengeResponse = await ageVerificationApi.platformChallenge(signal);
    const { id, challenge } = challengeResponse.data?.data ?? {};
    if (typeof id !== "string" || typeof challenge !== "string" || signal?.aborted) return "FALLBACK";
    const requestHash = await platformAgeRequestHash(owner, challenge, claim);
    let response;
    if (claim.platform === "android") {
      await AppIntegrity.prepareIntegrityTokenProviderAsync(PLAY_PROJECT_NUMBER);
      if (signal?.aborted) return "FALLBACK";
      const integrityToken = await AppIntegrity.requestIntegrityCheckAsync(requestHash);
      if (signal?.aborted) return "FALLBACK";
      response = await ageVerificationApi.platformComplete({ id, challenge, claim, integrityToken }, signal);
    } else {
      const keyId = await AppIntegrity.generateKeyAsync();
      if (signal?.aborted) return "FALLBACK";
      const attestation = await AppIntegrity.attestKeyAsync(keyId, requestHash);
      if (signal?.aborted) return "FALLBACK";
      response = await ageVerificationApi.platformComplete({ id, challenge, claim, keyId, attestation }, signal);
    }
    return response.data?.data?.verified === true ? "VERIFIED" : "FALLBACK";
  } catch { return "FALLBACK"; }
}
