const fs = require('node:fs'), path = require('node:path');
const { parseEnv } = require('node:util');
const target = path.resolve(__dirname, '../.env.didit.local');
const API = 'https://verification.didit.me/v3/webhook/destinations/';
async function main() {
  const env = parseEnv(fs.readFileSync(target, 'utf8'));
  for (const prefix of ['DIDIT', 'DIDIT_SANDBOX']) {
    if (env[`${prefix}_WEBHOOK_SECRET`]) { console.log(`${prefix}: existing signing secret preserved`); continue; }
    const response = await fetch(API, { method: 'POST', headers: { 'x-api-key': env[`${prefix}_API_KEY`], 'Content-Type': 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(15000),
      body: JSON.stringify({ label: 'KA Bijoux +18', url: 'https://kabijoux.com.br/api/webhooks/age-verification', enabled: false, webhook_version: 'v3', subscribed_events: ['status.updated', 'data.updated'] }) });
    if (!response.ok) { console.log(JSON.stringify({ operation: 'create disabled webhook', scope: prefix, status: response.status })); throw Error('Provider refused destination; raw payload suppressed'); }
    const data = await response.json();
    if (typeof data.secret_shared_key !== 'string' || data.secret_shared_key.length < 32 || typeof data.uuid !== 'string') throw Error('Provider signing secret missing');
    fs.appendFileSync(target, `${prefix}_WEBHOOK_SECRET=${JSON.stringify(data.secret_shared_key)}\n${prefix}_WEBHOOK_ID=${data.uuid}\n`, { mode: 0o600 });
    console.log(JSON.stringify({ scope: prefix, destination: data.uuid, enabled: data.enabled, secretSaved: true }));
  }
  if (!env.AGE_PUBLIC_ORIGIN) fs.appendFileSync(target, 'AGE_PUBLIC_ORIGIN=https://kabijoux.com.br\n');
}
main().catch(error => { console.error(error.message); process.exitCode = 2; });
