const crypto = require("node:crypto");
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const path = require("node:path");
const { protect } = require("./private-local-file.cjs");

const backendDir = path.resolve(__dirname, "../..");
const envPath = path.join(backendDir, ".env.bling.local");
const rootEnvPath = path.resolve(backendDir, "../.env.local");
const allowedConfigKeys = new Set(["BLING_CLIENT_ID", "BLING_CLIENT_SECRET", "BLING_REDIRECT_URI", "BLING_INVITE_URL"]);
const configuredSources = {};
const tokenPath = path.join(backendDir, ".secrets", "bling-oauth.json");
const tokenEndpoint = "https://api.bling.com.br/Api/v3/oauth/token";
const apiOrigin = "https://api.bling.com.br/Api/v3";
const refreshSkewMs = 2 * 60 * 1000;
const allowedReadPaths = [
  /^\/produtos(?:\/\d+)?$/,
  /^\/estoques\/saldos$/,
  /^\/categorias\/produtos(?:\/\d+)?$/,
];

let refreshInFlight = null;

function loadLocalEnv() {
 for (const file of [envPath, rootEnvPath]) {
  if (!fs.existsSync(file)) continue;
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const match = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(trimmed);
    if (!match || !allowedConfigKeys.has(match[1]) || process.env[match[1]] !== undefined) continue;
    let value = match[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!value.trim()) continue;
    process.env[match[1]] = value;
    configuredSources[match[1]] = file;
  }
 }
}

function requireConfig() {
  loadLocalEnv();
  const clientId = process.env.BLING_CLIENT_ID?.trim();
  const clientSecret = process.env.BLING_CLIENT_SECRET?.trim();
  const redirectUri = process.env.BLING_REDIRECT_URI?.trim();
  const inviteUrl = process.env.BLING_INVITE_URL?.trim() || null;
  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error("A configuração Bling existente está incompleta em backend/.env.bling.local e .env.local da raiz KA. Nenhuma credencial foi alterada.");
  }
  return { clientId, clientSecret, redirectUri, inviteUrl };
}

function readTokenStore() {
  if (!fs.existsSync(tokenPath)) return null;
  const parsed = JSON.parse(fs.readFileSync(tokenPath, "utf8"));
  if (!parsed.access_token || !parsed.refresh_token || !Number.isFinite(parsed.expires_at)) {
    throw new Error("O cofre local do Bling está incompleto. Execute novamente a autorização OAuth.");
  }
  return parsed;
}

async function writeTokenStore(payload) {
  if (!payload?.access_token || !payload?.refresh_token || !Number.isFinite(Number(payload.expires_in))) {
    throw new Error("O Bling não retornou um par de tokens válido.");
  }
  const directory = path.dirname(tokenPath);
  await fsp.mkdir(directory, { recursive: true });
  const record = {
    access_token: payload.access_token,
    refresh_token: payload.refresh_token,
    token_type: payload.token_type || "Bearer",
    scope: payload.scope || "",
    expires_at: Date.now() + Number(payload.expires_in) * 1000,
    updated_at: new Date().toISOString(),
  };
  const temporary = `${tokenPath}.${process.pid}.${crypto.randomBytes(6).toString("hex")}.tmp`;
  await fsp.writeFile(temporary, "", { encoding: "utf8", mode: 0o600, flag: "wx" });
  protect(temporary);
  await fsp.writeFile(temporary, JSON.stringify(record, null, 2), { encoding: "utf8", mode: 0o600 });
  await fsp.rename(temporary, tokenPath);
  return record;
}

async function tokenRequest(body) {
  const { clientId, clientSecret } = requireConfig();
  const basic = Buffer.from(`${clientId}:${clientSecret}`, "utf8").toString("base64");
  const response = await fetch(tokenEndpoint, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      Accept: "1.0",
      "Content-Type": "application/x-www-form-urlencoded",
      "enable-jwt": "1",
    },
    body: new URLSearchParams(body),
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    throw new Error(`Falha OAuth do Bling (HTTP ${response.status}). As credenciais não foram exibidas.`);
  }
  return response.json();
}

async function exchangeAuthorizationCode(code) {
  const clean = String(code || "").trim();
  if (!clean) throw new Error("Authorization code ausente.");
  return writeTokenStore(await tokenRequest({ grant_type: "authorization_code", code: clean }));
}

async function refreshTokens(refreshToken) {
  return writeTokenStore(await tokenRequest({ grant_type: "refresh_token", refresh_token: refreshToken }));
}

async function getAccessToken() {
  requireConfig();
  const current = readTokenStore();
  if (!current) throw new Error("A integração ainda não foi autorizada. Execute npm run bling:oauth:authorize.");
  if (current.expires_at - Date.now() > refreshSkewMs) return current.access_token;
  if (current.managed_by === "official-KA-backend") throw new Error("A renovação desta autorização é gerenciada pelo backend oficial KA. Não reutilize o refresh token local para evitar concorrência.");
  if (!refreshInFlight) {
    refreshInFlight = refreshTokens(current.refresh_token).finally(() => {
      refreshInFlight = null;
    });
  }
  return (await refreshInFlight).access_token;
}

function assertReadOnlyPath(endpoint) {
  const relativeEndpoint = String(endpoint || "");
  if (!relativeEndpoint.startsWith("/") || relativeEndpoint.startsWith("//")) {
    throw new Error("Endpoint inválido para a política de leitura do Bling.");
  }
  const url = new URL(`${apiOrigin}${relativeEndpoint}`);
  if (url.origin !== new URL(apiOrigin).origin || !url.pathname.startsWith("/Api/v3/")) {
    throw new Error("Destino externo bloqueado pela política de leitura do Bling.");
  }
  const relative = url.pathname.slice("/Api/v3".length);
  if (!allowedReadPaths.some((pattern) => pattern.test(relative))) {
    throw new Error(`Endpoint não autorizado para leitura: ${relative}`);
  }
  return url;
}

async function blingRead(endpoint, params = undefined) {
  const url = assertReadOnlyPath(endpoint);
  if (params) {
    const entries = params instanceof URLSearchParams ? params.entries() : Object.entries(params);
    for (const [key, value] of entries) {
      if (Array.isArray(value)) value.forEach((item) => url.searchParams.append(key, String(item)));
      else if (value !== undefined && value !== null) url.searchParams.append(key, String(value));
    }
  }
  const response = await fetch(url, {
    method: "GET",
    headers: { Authorization: `Bearer ${await getAccessToken()}`, Accept: "application/json" },
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`Consulta de leitura ao Bling falhou (HTTP ${response.status}) em ${url.pathname}.`);
  const payload = await response.json();
  return payload?.data;
}

function authorizationUrl(state) {
  const { clientId } = requireConfig();
  const url = new URL("https://www.bling.com.br/Api/v3/oauth/authorize");
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("state", state);
  return url.toString();
}

function safeStatus() {
  loadLocalEnv();
  const token = readTokenStore();
  return {
    envPath,
    rootEnvPath,
    configuredSources: { ...configuredSources },
    tokenPath,
    clientIdConfigured: Boolean(process.env.BLING_CLIENT_ID?.trim()),
    clientSecretConfigured: Boolean(process.env.BLING_CLIENT_SECRET?.trim()),
    redirectUriConfigured: Boolean(process.env.BLING_REDIRECT_URI?.trim()),
    inviteUrlConfigured: Boolean(process.env.BLING_INVITE_URL?.trim()),
    authorized: Boolean(token),
    tokenManagedBy: token?.managed_by || "local-KA-client",
    tokenExpired: token ? token.expires_at <= Date.now() : null,
    tokenExpiresAt: token ? new Date(token.expires_at).toISOString() : null,
    scopeConfigured: token ? Boolean(token.scope) : false,
  };
}

module.exports = {
  authorizationUrl,
  blingRead,
  envPath,
  exchangeAuthorizationCode,
  getAccessToken,
  requireConfig,
  safeStatus,
  tokenPath,
};
