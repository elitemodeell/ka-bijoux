// Official KA Bijoux 1.1.6 (21) AAB upload and production submission.
// Requires a locally validated signed AAB and preserves the current release
// until Google Play accepts the new edit.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { credential } = require('./official-google-play.cjs');

const PACKAGE = 'com.kabijoux.app';
const VERSION_CODE = '21';
const ROOT = path.resolve(__dirname, '../..');
const RECEIPT = path.join(ROOT, 'artifacts/home-adult-shortcut/google-play-v21-production-submission.json');
const AAB = path.resolve(process.argv[2] ?? '');

async function oauth() {
  const { key } = credential();
  const enc = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const head = enc({ alg: 'RS256', typ: 'JWT' }) + '.' + enc({ iss: key.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 1800 });
  const assertion = head + '.' + crypto.sign('RSA-SHA256', Buffer.from(head), key.private_key).toString('base64url');
  key.private_key = undefined;
  const response = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }), signal: AbortSignal.timeout(30000) });
  assert(response.ok, 'Official KA Bijoux publisher OAuth failed');
  return (await response.json()).access_token;
}
async function main() {
  assert(process.argv[2] && fs.statSync(AAB).isFile() && AAB.endsWith('.aab'), 'Pass the validated v21 AAB path');
  assert(fs.statSync(AAB).size > 10 * 1024 * 1024, 'AAB unexpectedly small');
  const sha = crypto.createHash('sha256');
  for await (const chunk of fs.createReadStream(AAB)) sha.update(chunk);
  const aabSha256 = sha.digest('hex');
  const token = await oauth();
  const base = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/' + PACKAGE;
  async function api(method, route, body) {
    const response = await fetch(base + route, { method, headers: { Authorization: 'Bearer ' + token, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(60000), redirect: 'error' });
    const raw = await response.text();
    if (!response.ok) throw Error(method + ' ' + route.split('?')[0] + ' HTTP ' + response.status + ': ' + raw.slice(0, 350));
    return raw ? JSON.parse(raw) : {};
  }
  const edit = await api('POST', '/edits', {});
  let committed = false;
  try {
    const [track, bundles] = await Promise.all([api('GET', '/edits/' + edit.id + '/tracks/production'), api('GET', '/edits/' + edit.id + '/bundles')]);
    assert.equal(track.track, 'production');
    if (track.releases?.some(release => release.status === 'completed' && release.versionCodes?.includes(VERSION_CODE))) {
      console.log(JSON.stringify({ alreadySubmitted: true, package: PACKAGE, versionCode: 21, track: 'production' }));
      return;
    }
    assert(track.releases?.some(release => release.versionCodes?.includes('20') && release.status === 'completed'), 'Production baseline changed; inspect before publishing');
    if (!bundles.bundles?.some(bundle => String(bundle.versionCode) === VERSION_CODE)) {
      const upload = await fetch('https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/' + PACKAGE + '/edits/' + edit.id + '/bundles?uploadType=media', { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/octet-stream' }, body: fs.createReadStream(AAB), duplex: 'half', signal: AbortSignal.timeout(300000), redirect: 'error' });
      const body = await upload.text();
      if (!upload.ok) throw Error('Official Play AAB upload HTTP ' + upload.status + ': ' + body.slice(0, 350));
      assert.equal(String(JSON.parse(body).versionCode), VERSION_CODE, 'Uploaded AAB versionCode mismatch');
    }
    const release = {
      name: '1.1.6 (21) - acesso +18 aprimorado',
      versionCodes: [VERSION_CODE],
      status: 'completed',
      releaseNotes: [{ language: 'pt-BR', text: 'Acesso +18 com sinal et\u00e1rio confirmado do Google Play e valida\u00e7\u00e3o de integridade, quando dispon\u00edveis. A verifica\u00e7\u00e3o Didit permanece dispon\u00edvel para clientes sem sinal suficiente. Melhorias na navega\u00e7\u00e3o, no cat\u00e1logo, no carrinho e na finaliza\u00e7\u00e3o da compra. A \u00e1rea Sex Shop +18 mant\u00e9m autentica\u00e7\u00e3o, imagens privadas e autoriza\u00e7\u00e3o no servidor.' }],
    };
    await api('PUT', '/edits/' + edit.id + '/tracks/production', { track: 'production', releases: [release] });
    await api('POST', '/edits/' + edit.id + ':commit?changesInReviewBehavior=CANCEL_IN_REVIEW_AND_SUBMIT', {});
    committed = true;
    const read = await api('POST', '/edits', {});
    try {
      const production = await api('GET', '/edits/' + read.id + '/tracks/production');
      assert(production.releases?.some(item => item.status === 'completed' && item.versionCodes?.includes(VERSION_CODE)), 'Production track readback failed');
      const result = { at: new Date().toISOString(), package: PACKAGE, version: '1.1.6', versionCode: 21, track: 'production', rolloutPercent: 100, apiReleaseStatus: 'completed', aabSha256, committed: true, consoleReviewState: 'not exposed by Publisher API' };
      fs.writeFileSync(RECEIPT, JSON.stringify(result, null, 2));
      console.log(JSON.stringify(result));
    } finally { await api('DELETE', '/edits/' + read.id); }
  } finally { if (!committed) await api('DELETE', '/edits/' + edit.id).catch(() => {}); }
}
main().catch(error => { console.error(error.message); process.exitCode = 2; });
