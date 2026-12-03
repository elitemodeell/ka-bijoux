const fs = require("node:fs");
const path = require("node:path");

const source = process.env.KA_GOOGLE_SERVICES_JSON;
const destination = path.join(__dirname, "../android/app/google-services.json");

if (process.env.EAS_BUILD_PLATFORM === "android" && source) {
  const config = JSON.parse(fs.readFileSync(source, "utf8"));
  if (!config.client?.some((client) =>
    client.client_info?.android_client_info?.package_name === "com.kabijoux.app"
  )) {
    throw new Error("O arquivo Firebase precisa conter o app Android com.kabijoux.app.");
  }
  if (path.resolve(source) !== destination) fs.copyFileSync(source, destination);
}
