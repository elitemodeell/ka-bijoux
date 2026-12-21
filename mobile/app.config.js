const { assertStagingEnvironment } = require("./scripts/homologation-config.cjs");
const { assertCurrentEnvironment } = require("../shared/current-testflight-config.cjs");

module.exports = ({ config }) => {
  const profile = process.env.EAS_BUILD_PROFILE;
  const previewVersion = process.env.KA_IOS_HOMOLOGATION_VERSION;
  const previewBuildNumber = process.env.KA_IOS_HOMOLOGATION_BUILD_NUMBER;
  const runtimeVersion = process.env.KA_EAS_RUNTIME_VERSION?.trim();
  const legacyAndroidTrackingOta = process.env.KA_ORDER_TRACKING_LEGACY_ANDROID_OTA === "1" && !process.env.EAS_BUILD_PLATFORM;
  const ownerValidation=profile==="testflight-owner-validation";
  const currentTestflight=profile==="testflight-adult-security" || ownerValidation;
  if (runtimeVersion && !["1.2.0"].includes(runtimeVersion) && !(legacyAndroidTrackingOta && runtimeVersion === "1.0.0")) {
    throw new Error("KA_EAS_RUNTIME_VERSION deve ser um runtime publicado da KA Bijoux.");
  }
  const nonProduction = ["development", "preview"].includes(profile) ||
    profile === "testflight-homologation" ||
    process.env.EXPO_PUBLIC_KA_ENVIRONMENT === "homologation";

  if (nonProduction || currentTestflight) {
    if(currentTestflight) assertCurrentEnvironment(process.env); else assertStagingEnvironment(process.env);
    if (currentTestflight &&
        (process.env.EXPO_PUBLIC_APP_DISTRIBUTION !== "APP_STORE" || process.env.EXPO_PUBLIC_KA_ENVIRONMENT !== "current-testflight")) {
      throw new Error("The security TestFlight profile requires APP_STORE and the explicitly selected current project.");
    }
    if (Boolean(previewVersion) !== Boolean(previewBuildNumber) ||
        (previewVersion && (!/^\d+\.\d+\.\d+$/.test(previewVersion) || !/^[1-9]\d*$/.test(previewBuildNumber)))) {
      throw new Error("Provide both a valid iOS marketing version and a positive build number.");
    }

    const ios = {
      ...config.ios,
      ...(previewVersion ? { buildNumber: previewBuildNumber } : {}),
    };
    return {
      ...config,
      ...(previewVersion ? { version: previewVersion } : {}),
      ios,
      extra: { ...config.extra, distribution: process.env.EXPO_PUBLIC_APP_DISTRIBUTION ?? config.extra?.distribution, environment: currentTestflight?"current-testflight":"homologation" },
      plugins: ["development", "preview"].includes(profile)
        ? config.plugins?.map((plugin) => Array.isArray(plugin) && plugin[0] === "expo-notifications"
          ? [plugin[0], { ...plugin[1], mode: "development" }]
          : plugin)
        : config.plugins,
      ...(ownerValidation ? { runtimeVersion: "1.2.1-owner-validation" } : runtimeVersion ? { runtimeVersion } : {}),
      updates: { ...config.updates, enabled: ownerValidation, requestHeaders: { ...config.updates?.requestHeaders, "expo-channel-name": ownerValidation ? "testflight-owner-validation" : profile ?? "preview" } },
    };
  }

  return runtimeVersion ? { ...config, runtimeVersion, ...(legacyAndroidTrackingOta ? { version: "1.1.2" } : {}) } : config;
};
