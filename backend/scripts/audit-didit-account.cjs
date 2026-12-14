// Read-only inspection of the exact KA Bijoux organization; no session writes.
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const { DiditMcpClient } = require("./didit-mcp-client.cjs");
const ORG = "bdc93d0d-c164-4bb2-8c68-40f39862fa8b", LIVE = "ce89e5bd-d8a8-4689-a14f-6270c24abfbf", SANDBOX = "3d541874-0a50-4fec-a6ac-5223aa44b23e";
function unpack(result) {
  if (result.isError) throw Error("Didit read-only tool returned an error; raw payload suppressed");
  return result.structuredContent ?? JSON.parse(result.content.find(item => item.type === "text").text);
}
function redact(value) {
  if (Array.isArray(value)) return value.map(redact);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, /secret|token|password|api_key|email|phone|card_number/i.test(key) ? "[redacted]" : redact(child)]));
}
async function main() {
  const client = new DiditMcpClient(), report = { at: new Date().toISOString(), readOnly: true };
  try {
    await client.start(); const context = unpack(await client.call("didit_context_get"));
    const org = context.organizations.find(row => row.organization_id === ORG);
    assert.equal(org?.organization_name, "KA Bijoux");
    assert(org.applications.some(app => app.application_id === LIVE && app.mode === "live"));
    assert(org.applications.some(app => app.application_id === SANDBOX && app.mode === "sandbox"));
    report.identity = org;
    for (const [key, name, args] of [
      ["balance", "didit_org_get_balance", { organization_id: ORG, include_details: true }],
      ["entitlements", "didit_org_entitlements_get", { organization_id: ORG }],
      ["liveWorkflows", "didit_workflow_list", { organization_id: ORG, application_id: LIVE, include_age_assurance: true, limit: 100 }],
      ["sandboxWorkflows", "didit_workflow_list", { organization_id: ORG, application_id: SANDBOX, include_age_assurance: true, limit: 100 }],
    ]) report[key] = redact(unpack(await client.call(name, args)));
    fs.writeFileSync(path.resolve(__dirname, "../../artifacts/home-adult-shortcut/didit-account-audit.json"), JSON.stringify(report, null, 2));
    console.log(JSON.stringify({ identity: report.identity, balance: report.balance, entitlements: report.entitlements, liveWorkflows: report.liveWorkflows, sandboxWorkflows: report.sandboxWorkflows }));
  } finally { client.close(); }
}
if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 2; });
module.exports = { ORG, LIVE, SANDBOX, unpack, redact };
