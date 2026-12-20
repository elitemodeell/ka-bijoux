import * as Crypto from "expo-crypto";
import type { NativeAgeSignal } from "./platform-age-signal";

/** Must match the server tuple exactly; neither this digest nor a client claim is age proof. */
export async function platformAgeRequestHash(customerId: string, challenge: string, claim: NativeAgeSignal): Promise<string> {
  if (!customerId || !challenge || challenge.length < 32) throw Error("AGE_CHALLENGE_INVALID");
  const tuple = claim.platform === "ios"
    ? ["ka-platform-age-v1", customerId, challenge, "ios", claim.lowerBound, claim.upperBound, claim.declaration]
    : ["ka-platform-age-v1", customerId, challenge, "android", claim.lowerBound, claim.upperBound, claim.sharing, claim.source];
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, JSON.stringify(tuple));
}
