import { Platform } from "react-native";
import * as AgeRange from "expo-age-range";

export type NativeAgeSignal =
  | { platform: "ios"; lowerBound: number | null; upperBound: number | null; declaration: "confirmed" | "selfDeclared" | "guardianDeclared" | null }
  | { platform: "android"; lowerBound: number | null; upperBound: number | null; sharing: "SHARED"; source: "TIER_A" | "TIER_B" | "TIER_C" | "TIER_D" | null };

/**
 * Reads the real OS/Play signal. This value must never authorize server data
 * until the backend verifies a fresh, account-bound app integrity proof.
 */
export async function requestNativeAgeSignal(): Promise<NativeAgeSignal | null> {
  if (Platform.OS === "ios") {
    // expo-age-range returns a synthetic adult result on unsupported iOS.
    // iOS 26.5 also provides the unified `confirmed` declaration.
    const osVersion = Number.parseFloat(String(Platform.Version));
    if (!Number.isFinite(osVersion) || osVersion < 26.5) return null;
    try {
      const range = await AgeRange.requestAgeRangeAsync({ threshold1: 18 });
      if (range.ageRangeDeclaration == null) return null;
      return {
        platform: "ios",
        lowerBound: range.lowerBound,
        upperBound: range.upperBound,
        declaration: range.ageRangeDeclaration,
      };
    } catch { return null; }
  }
  if (Platform.OS === "android") {
    const apiLevel = Number(Platform.Version);
    if (!Number.isFinite(apiLevel) || apiLevel < 23) return null;
    try {
      const sharing = await AgeRange.requestAgeSignalsAccessAsync();
      if (sharing !== "SHARED") return null;
      const range = await AgeRange.requestAgeRangeAsync({ threshold1: 18 });
      if (range.lowerBound == null && range.upperBound == null) return null;
      return {
        platform: "android",
        lowerBound: range.lowerBound,
        upperBound: range.upperBound,
        sharing,
        source: range.ageRangeSource ?? null,
      };
    } catch { return null; }
  }
  return null;
}
