// Uses the pre-existing Didit Sandbox only. Never writes a customer/evidence row.
// Hosted URLs, session tokens and synthetic identity reports are not logged/saved.
const fs = require('node:fs'), path = require('node:path'), { parseEnv } = require('node:util'), { randomBytes } = require('node:crypto');
const env = parseEnv(fs.readFileSync(path.resolve(__dirname, '../.env.didit.local'), 'utf8'));
const output = path.resolve(__dirname, '../../artifacts/home-adult-shortcut/didit-sandbox-results.json');
const { DiditMcpClient } = require('./didit-mcp-client.cjs');
const { ORG, SANDBOX, unpack } = require('./audit-didit-account.cjs');
async function request(route, body) {
  const r = await fetch('https://verification.didit.me' + route, { method: body ? 'POST' : 'GET', headers: { 'x-api-key': env.DIDIT_SANDBOX_API_KEY, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, redirect: 'error', signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw Error(`Didit Sandbox API HTTP ${r.status} (${route.replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/g, '[session]')}); payload suppressed`);
  return r.json();
}
async function main() {
  const catalog = await request('/v1/sandbox/scenarios/');
  fs.writeFileSync(path.resolve(__dirname, '../../artifacts/home-adult-shortcut/didit-sandbox-catalog.json'), JSON.stringify(catalog, null, 2));
  const scenarios = process.argv.slice(2);
  if (!scenarios.length) { console.log(JSON.stringify(catalog.scenarios.filter(x => x.steps?.some(s => ['OCR', 'FACE_MATCH', 'LIVENESS'].includes(s))).map(x => ({ slug: x.slug, status: x.default_status })))); return; }
  const report = { at: new Date().toISOString(), application: env.DIDIT_SANDBOX_APPLICATION_ID, mode: 'sandbox', productionEvidenceWritten: false, tests: [] };
  const client = await new DiditMcpClient().start();
  try {
  for (const scenario of scenarios) {
    const created = await request('/v3/session/', { workflow_id: env.DIDIT_SANDBOX_WORKFLOW_ID, vendor_data: `ka18:contracttest${Date.now()}:${randomBytes(32).toString('base64url')}`,
      metadata: { purpose: 'ka-age-18', policy_version: '2026-12-didit-document-v1' }, callback: 'https://kabijoux.com.br/maioridade', callback_method: 'initiator', language: 'pt-BR' });
    const hosted = new URL(created.url);
    if (hosted.origin !== 'https://verify.didit.me' || hosted.search || hosted.hash || !/^\/(?:pt(?:-BR)?\/)?session\/[A-Za-z0-9_-]{12}\/?$/.test(hosted.pathname)) throw Error('Hosted URL contract differs');
    unpack(await client.call('didit_session_simulate', { organization_id: ORG, application_id: SANDBOX, session_id: created.session_id, scenario, send_webhooks: false }));
    const decision = await request(`/v3/session/${created.session_id}/decision/`);
    if (decision.environment !== 'sandbox' || decision.workflow_id !== env.DIDIT_SANDBOX_WORKFLOW_ID) throw Error('Sandbox isolation mismatch');
    const item = { scenario, sessionId: created.session_id, status: decision.status, environment: decision.environment,
      validHostedUrl: true, decisionFields: Object.keys(decision), checks: Object.fromEntries(['id_verifications', 'liveness_checks', 'face_matches'].map(k => [k, (decision[k] || []).map(c => ({ status: c.status, hasDateOfBirth: typeof c.date_of_birth === 'string', hasIssuer: typeof c.issuing_state === 'string', ageType: typeof c.age }))])) };
    report.tests.push(item); fs.writeFileSync(output, JSON.stringify(report, null, 2));
    console.log(JSON.stringify({ scenario, status: item.status, environment: item.environment, checks: item.checks }));
  }
  } finally { client.close(); }
}
main().catch(error => { console.error(error.message); process.exitCode = 2; });
