// User authorized these exact application-scoped credentials on 2026-12-14.
// One-shot: secrets go directly to an ignored backend-only file, never stdout.
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const { DiditMcpClient } = require('./didit-mcp-client.cjs');
const { ORG, LIVE, SANDBOX, unpack } = require('./audit-didit-account.cjs');
const target = path.resolve(__dirname, '../.env.didit.local');
async function main() {
  execFileSync('git', ['check-ignore', '--quiet', target], { cwd: path.resolve(__dirname, '../..') });
  const client = new DiditMcpClient();
  try {
    await client.start();
    const context = unpack(await client.call('didit_context_get'));
    if (context.organizations.find(x => x.organization_id === ORG)?.organization_name !== 'KA Bijoux') throw Error('Organization mismatch');
    for (const [mode, application, workflow] of [['LIVE', LIVE, 'a52f5d13-7505-4263-acf8-159b3a98810f'], ['SANDBOX', SANDBOX, 'ab90a065-e607-4d8e-ac47-4ed331272b0e']]) {
      const prefix = mode === 'LIVE' ? 'DIDIT' : 'DIDIT_SANDBOX';
      if (fs.existsSync(target) && fs.readFileSync(target, 'utf8').includes(`${prefix}_API_KEY=`)) { console.log(`${mode}: existing saved credential preserved`); continue; }
      const response = unpack(await client.call('didit_org_create_api_key', {
        organization_id: ORG, application_id: application, label: 'KA Bijoux backend +18',
        scopes: { sessions: 'write', decisions: 'read', workflows: 'read', webhooks: 'write' }, workflow_ids: [workflow], confirm: true,
      }));
      const candidates = [];
      const walk = value => { if (!value || typeof value !== 'object') return; for (const [key, child] of Object.entries(value)) {
        if (['api_key', 'key', 'secret', 'secret_key'].includes(key) && typeof child === 'string' && child.length >= 24 && child !== '[REDACTED]') candidates.push(child);
        else if (child && typeof child === 'object') walk(child);
      }};
      walk(response);
      const secrets = [...new Set(candidates)];
      if (secrets.length !== 1) { fs.writeFileSync(target + '.recovery', JSON.stringify(response), { flag: 'wx', mode: 0o600 }); throw Error('Credential response differs from documented schema; saved securely for local inspection'); }
      fs.appendFileSync(target, `${prefix}_API_KEY=${JSON.stringify(secrets[0])}\n${prefix}_APPLICATION_ID=${application}\n${prefix}_WORKFLOW_ID=${workflow}\n`, { mode: 0o600 });
      console.log(`${mode}: restricted key saved to ignored backend secret file`);
    }
  } finally { client.close(); }
}
main().catch(() => { console.error('Didit credential provisioning failed; provider payload suppressed. Check metadata before retrying.'); process.exitCode = 2; });
