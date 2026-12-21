// Read-only local preflight. Does not build, log in, upload or change EAS/Apple services.
const fs = require("node:fs");
const path = require("node:path");
const { environmentChecks, readEnvFile } = require("./homologation-config.cjs");
const {currentEnvironmentChecks}=require("../../shared/current-testflight-config.cjs");
const PROFILE = "testflight-adult-security";
function resolveProfile(eas, name = PROFILE, seen = new Set()) {
  if (seen.has(name) || !eas.build?.[name]) throw new Error("Missing or circular EAS profile.");
  seen.add(name);
  const profile = eas.build[name];
  const parent = profile.extends ? resolveProfile(eas, profile.extends, seen) : {};
  return { ...parent, ...profile, env: { ...parent.env, ...profile.env }, ios: { ...parent.ios, ...profile.ios } };
}
function checks(env) {
  return [
    ...(env.EXPO_PUBLIC_KA_ENVIRONMENT==="current-testflight"?currentEnvironmentChecks(env):environmentChecks(env)),
    { key: "APPLE_SIGNING_AND_ASC_ACCESS", ok: false, manual: "Confirm live Apple membership, signing capabilities, submission role and build uniqueness in App Store Connect. Cached EAS metadata is insufficient." },
    { key: "APP_STORE_CATALOG_REVIEW", ok: false, manual: "Deploy the reviewed security migration/backend and review permitted products/categories only after authorization; run real iPhone tests without unauthorized charges." },
  ];
}
function configChecks(eas, app, env) {
  const profile = resolveProfile(eas);
  const effective = { ...env, ...profile.env, EAS_BUILD_PROFILE: PROFILE };
  const results = [
    { key: "STORE_PROFILE", ok: profile.distribution === "store" && profile.autoIncrement === false && eas.cli.appVersionSource === "local" },
    { key: "ISOLATED_CHANNEL", ok: profile.channel === PROFILE && profile.environment === "production" },
    { key: "APPLE_CATALOG", ok: effective.EXPO_PUBLIC_APP_DISTRIBUTION === "APP_STORE" && effective.EXPO_PUBLIC_KA_ENVIRONMENT === "current-testflight" },
    { key: "IOS_IDENTITY", ok: app.ios.bundleIdentifier === "com.kabijoux.app" && app.extra.eas.projectId === "0d5ab81a-3a19-47f3-96e6-90d8e2767e93" && eas.submit?.[PROFILE]?.ios.ascAppId === "6798015933" },
    { key: "VERSION_AND_BUILD_FORMAT", ok: /^\d+\.\d+\.\d+$/.test(effective.KA_IOS_HOMOLOGATION_VERSION ?? "") && /^[1-9]\d*$/.test(effective.KA_IOS_HOMOLOGATION_BUILD_NUMBER ?? "") },
  ];
  return { results, effective };
}
if (require.main === module) {
  (async()=>{
  try {
    const args = process.argv.slice(2);
    if (args.includes("--eas-hook") && process.env.EAS_BUILD_PROFILE !== PROFILE) process.exit(0);
    const fileIndex = args.indexOf("--env-file");
    if (fileIndex >= 0 && !args[fileIndex + 1]) throw new Error("Provide the existing mobile public environment file.");
    const env = fileIndex >= 0 ? readEnvFile(path.resolve(args[fileIndex + 1])) : process.env;
    const root = path.resolve(__dirname, "..");
    const eas = JSON.parse(fs.readFileSync(path.join(root, "eas.json"), "utf8"));
    const app = JSON.parse(fs.readFileSync(path.join(root, "app.json"), "utf8")).expo;
    const config = configChecks(eas, app, env);
    const hook=args.includes("--eas-hook");
    const configOnly = args.includes("--config-only") || hook;
    const results = [...config.results, ...checks(config.effective).filter(item => !item.manual)];
    if(!configOnly||hook){
      if(!hook)results.push(require("./eas-staging-check.cjs").checkEasPreview(config.effective,"production"));
      results.push(await require("./probe-current-testflight.cjs").probeCurrent(config.effective));
    }
    if(!configOnly){
      if(!results.find(item=>item.key==="CURRENT_BACKEND_READY")?.ok){
        const media=results.find(item=>item.key==='CURRENT_BACKEND_READY')?.media||await require("./probe-current-media.cjs").probeMedia();
        results.push({key:"CURRENT_RESTRICTED_MEDIA_CLOSED",ok:media.ok,reason:`${media.checked}/${media.expected??0} known media endpoints checked; every source must be closed. ${media.reason}`});
      }
      try {
        const push=await require("./check-existing-apns.cjs").inspect();
        results.push({key:"EXISTING_APNS_ASSIGNED",ok:push.appPushKeyAssigned&&!push.additionalPages,reason:"An existing APNs key must be assigned to this iOS bundle to preserve push notifications. No credential was created or changed."});
      } catch {
        results.push({key:"EXISTING_APNS_ASSIGNED",ok:false,reason:"Existing EAS push credential metadata unavailable; do not assume notifications work."});
      }
      try{
        const apple=await require("./check-apple-testflight.cjs").auditApple();
        results.push({key:"APPLE_BUILD_AVAILABLE",ok:apple.ok},{key:"APPLE_LIVE_SIGNING",ok:apple.signingAvailable});
        results.push({key:"APPLE_18_PLUS_CONFIGURATION",ok:apple.ageRating18Configured,reason:"The intended 18+ native entry requires a truthful Apple questionnaire and 18+ rating/override in the applicable app-info record. Existing lower ratings or a local draft do not satisfy this gate."});
      }catch{
        results.push({key:"APPLE_SIGNING_AND_ASC_ACCESS",ok:false,manual:"Confirm read access using the existing EAS submission key or restore the authorized local .p8; check Apple history, certificate/profile and Apple Sign In/APNs capabilities."});
      }
    }
    for (const result of results) console.log(`${result.ok ? "OK" : "PENDING"} ${result.key}${!result.ok && (result.manual || result.reason) ? ": " + (result.manual || result.reason) : ""}`);
    if (results.every(item => item.ok)) {
      // Resolve the same dynamic Expo config; never start Metro or create native files.
      const previous = { ...process.env };
      try {
        Object.assign(process.env, config.effective);
        const resolved = require("../app.config.js")({ config: app });
        if (resolved.updates.enabled !== false || resolved.extra.distribution !== "APP_STORE") throw new Error("Unsafe resolved Expo config.");
      } finally {
        for (const key of Object.keys(process.env)) if (!Object.hasOwn(previous, key)) delete process.env[key];
        Object.assign(process.env, previous);
      }
    }
    console.log(`Profile: ${PROFILE}; candidate ${config.effective.KA_IOS_HOMOLOGATION_VERSION} (${config.effective.KA_IOS_HOMOLOGATION_BUILD_NUMBER}); iOS /api/app-store; OTA disabled.`);
    console.log(configOnly ? "CONFIGURATION CHECK: live backend/Apple release gates remain mandatory; the EAS hook also verifies the deployed backend." : "Full preflight uses the existing project/EAS/Apple read-only. Adult access stays closed; no sandbox provider is required to ship the general iOS catalogue.");
    console.log("No build, migration, upload or remote modification was started. Values and keys are not printed.");
    process.exitCode = results.every(result => result.ok) ? 0 : 2;
  } catch (error) { console.error(error.message); process.exitCode = 2; }
  })();
}
module.exports = { checks, resolveProfile, configChecks };
