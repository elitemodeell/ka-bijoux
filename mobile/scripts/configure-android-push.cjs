const fs = require("node:fs");
const path = require("node:path");

const source = process.env.KA_GOOGLE_SERVICES_JSON;
const destination = path.join(__dirname, "../android/app/google-services.json");

if (process.env.EAS_BUILD_PLATFORM === "android") {
  const configPath = source || destination;
  if (!fs.existsSync(configPath)) {
    // The published Android application has no Firebase/FCM credential assigned.
    // Preserve that state without making a newly introduced optional push setup
    // prevent updates to the existing store. An explicitly configured file must
    // still be valid; never silently discard an existing configuration.
    if (source) throw new Error("O arquivo KA_GOOGLE_SERVICES_JSON configurado não está disponível.");
    console.warn("Android: sem configuração Firebase/FCM existente. A atualização preserva esse estado; entrega push remota não está validada.");
    return;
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
