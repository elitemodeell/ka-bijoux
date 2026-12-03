const fs = require("node:fs");
const path = require("node:path");

const source = process.env.KA_GOOGLE_SERVICES_JSON;
const destination = path.join(__dirname, "../android/app/google-services.json");

if (process.env.EAS_BUILD_PLATFORM === "android") {
  const configPath = source || destination;
  if (!fs.existsSync(configPath)) {
    throw new Error("Configure KA_GOOGLE_SERVICES_JSON no projeto EAS oficial antes de gerar o Android com push.");
  }
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  if (!config.project_info?.project_id || !config.project_info?.project_number) {
    throw new Error("O arquivo Firebase precisa identificar o projeto e o remetente FCM.");
  }
  if (!config.client?.some((client) =>
    client.client_info?.android_client_info?.package_name === "com.kabijoux.app"
  )) {
    throw new Error("O arquivo Firebase precisa conter o app Android com.kabijoux.app.");
  }
  if (path.resolve(configPath) !== destination) fs.copyFileSync(configPath, destination);
}
