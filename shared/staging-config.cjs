const fs = require("node:fs");
const { Buffer } = require("node:buffer");

const productionHosts = ["kabijoux.com.br", "sxohqngzypmxtmuulfoa.supabase.co", "ka-bijoux.vercel.app", "ka-bijoux-ecommerce.vercel.app"];
function stagingOrigin(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    return url.protocol === "https:" && !url.username && !url.password &&
      url.pathname === "/" && !url.search && !url.hash &&
      !productionHosts.some(prod => host === prod || host.endsWith(`.${prod}`)) &&
      !/^(localhost|127\.|\[|0\.)/.test(host) && host.includes(".") &&
      !/\.(invalid|example|test|localhost)$/.test(host) && host !== "example.com";
  } catch { return false; }
}
function publicSupabaseKey(env) {
  const key = (env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "").trim();
  if (/^sb_publishable_[A-Za-z0-9_-]{16,}$/.test(key)) return true;
  try {
    const claims = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString());
    const ref = new URL(env.EXPO_PUBLIC_SUPABASE_URL).hostname.split(".")[0];
    return claims.role === "anon" && claims.ref === ref && Number(claims.exp) > Date.now() / 1000;
  } catch { return false; }
}
function environmentChecks(env) {
  return [
    ...["EXPO_PUBLIC_API_URL", "EXPO_PUBLIC_SITE_URL", "EXPO_PUBLIC_SUPABASE_URL"].map(key => ({ key, ok: stagingOrigin(env[key]) })),
    { key: "PUBLIC_STAGING_SUPABASE_KEY", ok: publicSupabaseKey(env) },
  ];
}
function assertStagingEnvironment(env) {
  const failed = environmentChecks(env).filter(item => !item.ok);
  if (failed.length) throw new Error(`Homologation configuration blocked: ${failed.map(item => item.key).join(", ")}. Use independent HTTPS services and a public Supabase key; production is forbidden.`);
}
// Explicit file only: never silently load this checkout's production .env files.
function readEnvFile(file) {
  const env = {};
  for (const line of fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/)) {
    if (!line.trim() || line.trimStart().startsWith("#")) continue;
    const match = line.match(/^([A-Z][A-Z0-9_]*)=(.*)$/);
    if (!match || Object.hasOwn(env, match[1])) throw new Error("Invalid or duplicate environment entry.");
    const value = match[2].trim();
    env[match[1]] = /^(".*"|'.*')$/.test(value) ? value.slice(1, -1) : value;
  }
  return env;
}
module.exports = { stagingOrigin, publicSupabaseKey, environmentChecks, assertStagingEnvironment, readEnvFile };
