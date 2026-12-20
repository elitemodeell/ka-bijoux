// Prepare the signed KA Bijoux v17 AAB on the official production track as a draft.
// A draft is not served to users or sent for review. App Content must be checked
// in the Play Console before changing the release to completed.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { credential } = require('./official-google-play.cjs');

const PACKAGE = 'com.kabijoux.app';
const ROOT = path.resolve(__dirname, '../..');
const AAB = path.join(ROOT, 'artifacts/home-adult-shortcut/KA-Bijoux-1.1.4-vc17-sexshop-version-gate.aab');
const RECEIPT = path.join(ROOT, 'artifacts/home-adult-shortcut/google-play-v17-draft.json');
const EXPECTED_SHA = '1e180e92f95a6e2c8d863af663cc2beecde3deff1dade4f2e0c76d940f119775';

async function token() {
  const { key } = credential();
  const enc = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const claims = `${enc({ alg: 'RS256', typ: 'JWT' })}.${enc({ iss: key.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 1800 })}`;
  const assertion = `${claims}.${crypto.sign('RSA-SHA256', Buffer.from(claims), key.private_key).toString('base64url')}`;
  key.private_key = undefined;
  const response = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }), signal: AbortSignal.timeout(30000) });
  assert(response.ok, `OAuth HTTP ${response.status}`);
  return (await response.json()).access_token;
}

async function main() {
  assert(!fs.existsSync(RECEIPT), 'Draft receipt already exists; inspect before repeating');
  const hash = crypto.createHash('sha256');
  for await (const chunk of fs.createReadStream(AAB)) hash.update(chunk);
  assert.equal(hash.digest('hex'), EXPECTED_SHA, 'AAB checksum mismatch');
  const accessToken = await token();
  const base = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE}`;
  const headers = { Authorization: `Bearer ${accessToken}` };
  async function api(method, suffix, body) {
    const response = await fetch(`${base}${suffix}`, { method, headers: { ...headers, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(60000) });
    const result = await response.text();
    if (!response.ok) throw Error(`${method} ${suffix} HTTP ${response.status}: ${result.slice(0, 500)}`);
    return result ? JSON.parse(result) : {};
  }
  const edit = await api('POST', '/edits', {});
  let committed = false;
  try {
    const track = await api('GET', `/edits/${edit.id}/tracks/production`);
    assert.equal(track.track, 'production');
    assert.deepEqual(track.releases?.map(r => ({ status: r.status, codes: r.versionCodes })), [{ status: 'completed', codes: ['16'] }], 'Production track changed; do not replace its release');
    const upload = await fetch(`https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/${PACKAGE}/edits/${edit.id}/bundles?uploadType=media`, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/octet-stream' }, body: fs.createReadStream(AAB), duplex: 'half', signal: AbortSignal.timeout(300000) });
    const uploadText = await upload.text();
    if (!upload.ok) throw Error(`AAB upload HTTP ${upload.status}: ${uploadText.slice(0, 500)}`);
    const bundle = JSON.parse(uploadText);
    assert.equal(String(bundle.versionCode), '17', 'Unexpected uploaded versionCode');
    const draft = { name: '1.1.4 (17) - Sex Shop +18', versionCodes: ['17'], status: 'draft', releaseNotes: [{ language: 'pt-BR', text: 'Acesso à vitrine Sex Shop +18 mediante login e verificação documental de maioridade pela Didit. Melhorias na navegação, catálogo, carrinho e pagamentos.' }] };
    const updated = await api('PUT', `/edits/${edit.id}/tracks/production`, { track: 'production', releases: [...track.releases, draft] });
    assert(updated.releases?.some(r => r.status === 'draft' && r.versionCodes?.includes('17')), 'Draft not returned by Play');
    assert(updated.releases?.some(r => r.status === 'completed' && r.versionCodes?.includes('16')), 'Version 16 missing from response');
    await api('POST', `/edits/${edit.id}:commit`, {});
    committed = true;
    const receipt = { at: new Date().toISOString(), package: PACKAGE, track: 'production', versionCode: 17, status: 'draft', version16Preserved: true, submittedForReview: false, aabSha256: EXPECTED_SHA };
    fs.writeFileSync(RECEIPT, JSON.stringify(receipt, null, 2));
    console.log(JSON.stringify(receipt));
  } finally {
    if (!committed) await api('DELETE', `/edits/${edit.id}`).catch(() => {});
  }
}

main().catch(error => { console.error(error.message); process.exitCode = 2; });
