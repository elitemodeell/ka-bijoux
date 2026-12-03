const productionHosts = new Set([
  "kabijoux.com.br",
  "www.kabijoux.com.br",
  "sxohqngzypmxtmuulfoa.supabase.co",
  "ka-bijoux.vercel.app",
  "ka-bijoux-ecommerce.vercel.app",
]);

module.exports = ({ config }) => {
  const profile = process.env.EAS_BUILD_PROFILE;
  const previewVersion = process.env.KA_IOS_HOMOLOGATION_VERSION;
  const previewBuildNumber = process.env.KA_IOS_HOMOLOGATION_BUILD_NUMBER;
  const runtimeVersion = process.env.KA_EAS_RUNTIME_VERSION?.trim();
  const legacyAndroidTrackingOta = process.env.KA_ORDER_TRACKING_LEGACY_ANDROID_OTA === "1" && !process.env.EAS_BUILD_PLATFORM;
  if (runtimeVersion && !["1.2.0"].includes(runtimeVersion) && !(legacyAndroidTrackingOta && runtimeVersion === "1.0.0")) {
    throw new Error("KA_EAS_RUNTIME_VERSION deve ser um runtime publicado da KA Bijoux.");
  }
  const nonProduction = ["development", "preview"].includes(profile) ||
    profile === "testflight-homologation" ||
    process.env.EXPO_PUBLIC_KA_ENVIRONMENT === "homologation";

  if (nonProduction) {
    for (const [key, address] of Object.entries({
      EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
      EXPO_PUBLIC_SITE_URL: process.env.EXPO_PUBLIC_SITE_URL,
      EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
    })) {
      if (!address) throw new Error(`Defina ${key} para a homologação.`);
      const url = new URL(address);
      if (url.protocol !== "https:" || productionHosts.has(url.hostname)) {
        throw new Error(`${key} deve apontar para um serviço HTTPS de homologação.`);
      }
    }
    if (!process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY && !process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY) {
      throw new Error("Defina a chave pública do Supabase de homologação.");
    }

    const ios = {
      ...config.ios,
      ...(previewVersion ? { buildNumber: previewBuildNumber } : {}),
    };
    return {
      ...config,
      ...(previewVersion ? { version: previewVersion } : {}),
      ios,
      plugins: ["development", "preview"].includes(profile)
        ? config.plugins?.map((plugin) => Array.isArray(plugin) && plugin[0] === "expo-notifications"
          ? [plugin[0], { ...plugin[1], mode: "development" }]
          : plugin)
        : config.plugins,
      ...(runtimeVersion ? { runtimeVersion } : {}),
      updates: { ...config.updates, enabled: false },
    };
  }

  return runtimeVersion ? { ...config, runtimeVersion, ...(legacyAndroidTrackingOta ? { version: "1.1.2" } : {}) } : config;
};
