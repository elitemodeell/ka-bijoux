// Authenticated GET only. Credentials and environment values stay in memory.
const fs = require("node:fs"), path = require("node:path");
const PROJECT = "prj_WZUX6Kg54AnzPuwBHdWzoKyqaDKG", TEAM = "team_9zGr0r3P83YZSymFbOArk88A";
async function readCurrentVercel() {
  const locations = [process.env.LOCALAPPDATA, process.env.APPDATA].filter(Boolean).map(base => path.join(base, "com.vercel.cli/Data/auth.json"));
  const authFile = locations.find(file => fs.existsSync(file));
  const token = process.env.VERCEL_TOKEN || (authFile && JSON.parse(fs.readFileSync(authFile, "utf8")).token);
  if (!token) throw new Error("Existing Vercel read access unavailable; no credentials changed.");
  async function get(endpoint, timeoutMs = 15000) {
    const url = new URL(endpoint, "https://api.vercel.com");
    if (url.origin !== "https://api.vercel.com") throw new Error("Unexpected Vercel origin.");
    url.searchParams.set("teamId", TEAM);
    const response = await fetch(url, { method: "GET", headers: { Authorization: `Bearer ${token}` }, redirect: "error", signal: AbortSignal.timeout(Math.min(timeoutMs, 90000)) });
    if (!response.ok) {
      let code = "unavailable";
      try { const body = await response.json(); if (/^[A-Za-z0-9_-]{1,80}$/.test(body?.error?.code ?? "")) code = body.error.code; } catch {}
      throw new Error(`Vercel read-only audit HTTP ${response.status} (${url.pathname}, ${code}); raw response suppressed.`);
    }
    return response.json();
  }
  const [project, alias, variables] = await Promise.all([get(`/v9/projects/${PROJECT}`), get("/v4/aliases/kabijoux.com.br"), get(`/v10/projects/${PROJECT}/env?decrypt=true`)]);
  const environment = {}, unreadable = [], duplicate = [], protectedVariables = [], productionKeys = [];
  for (const item of variables.envs || []) {
    if (!item.target?.includes("production")) continue;
    if (productionKeys.includes(item.key)) duplicate.push(item.key);
    productionKeys.push(item.key);
    if (item.type === "sensitive" && item.decrypted !== true) { protectedVariables.push(item.key); continue; }
    let value = item.value;
    if (item.type === "encrypted" && item.decrypted !== true) value = (await get(`/v1/projects/${PROJECT}/env/${encodeURIComponent(item.id)}`)).value;
    if (typeof value !== "string" || value === "[SENSITIVE]") unreadable.push(item.key);
    else environment[item.key] = value;
  }
  return { project, alias, environment, unreadable, duplicate, protectedVariables, productionKeys, get };
}
module.exports = { readCurrentVercel, PROJECT, TEAM };
