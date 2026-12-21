// Replace the unsubmitted v17 draft with the signed v18 bundle in the same
// official production track. Keep the published v16 release intact.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { credential } = require('./official-google-play.cjs');

const ROOT = path.resolve(__dirname, '../..');
const AAB = path.resolve(process.argv[2] || '');
const RECEIPT = path.join(ROOT, 'artifacts/home-adult-shortcut/google-play-v18-draft.json');
const PACKAGE = 'com.kabijoux.app';

async function oauth() {
  const { key } = credential();
  const enc = x => Buffer.from(JSON.stringify(x)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const claims = `${enc({ alg: 'RS256', typ: 'JWT' })}.${enc({ iss: key.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 1800 })}`;
  const assertion = `${claims}.${crypto.sign('RSA-SHA256', Buffer.from(claims), key.private_key).toString('base64url')}`;
  key.private_key = undefined;
  const response = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }), signal: AbortSignal.timeout(30000) });
  assert(response.ok, `Publisher OAuth HTTP ${response.status}`);
  return (await response.json()).access_token;
}

async function main() {
  assert(process.argv[2] && fs.statSync(AAB).isFile(), 'Pass the signed v18 AAB path');
  assert(!fs.existsSync(RECEIPT), 'v18 draft already recorded; inspect it before retrying');
  const hash = crypto.createHash('sha256');
  for await (const chunk of fs.createReadStream(AAB)) hash.update(chunk);
  const aabSha256 = hash.digest('hex');
  const token = await oauth();
  const base = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE}`;
  async function api(method, route, body) {
    const response = await fetch(base + route, { method, headers: { Authorization: `Bearer ${token}`, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(60000) });
    const raw = await response.text();
    if (!response.ok) throw Error(`${method} ${route} HTTP ${response.status}: ${raw.slice(0, 350)}`);
    return raw ? JSON.parse(raw) : {};
  }
  const edit = await api('POST', '/edits', {});
  let committed = false;
  try {
    const track = await api('GET', `/edits/${edit.id}/tracks/production`);
    assert.equal(track.track, 'production');
    const live = track.releases?.find(r => r.status === 'completed' && r.versionCodes?.length === 1 && r.versionCodes[0] === '16');
    const oldDraft = track.releases?.find(r => r.status === 'draft' && r.versionCodes?.length === 1 && r.versionCodes[0] === '17');
    assert(live && oldDraft && track.releases.length === 2, 'Production releases changed; inspect before editing');
    const upload = await fetch(`https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/${PACKAGE}/edits/${edit.id}/bundles?uploadType=media`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/octet-stream' }, body: fs.createReadStream(AAB), duplex: 'half', signal: AbortSignal.timeout(300000) });
    const uploadText = await upload.text();
    if (!upload.ok) throw Error(`AAB upload HTTP ${upload.status}: ${uploadText.slice(0, 350)}`);
    assert.equal(String(JSON.parse(uploadText).versionCode), '18', 'Unexpected bundle versionCode');
    const draft = { name: '1.1.4 (18) - Sex Shop +18 e acesso de revisão', versionCodes: ['18'], status: 'draft', releaseNotes: [{ language: 'pt-BR', text: 'Vitrine Sex Shop +18 com login e verificação Didit Live obrigatória para clientes. Conta de demonstração específica e declarada para avaliação da Google Play, sem aprovação Didit fictícia. Melhorias em navegação, catálogo, carrinho e pagamentos.' }] };
    const updated = await api('PUT', `/edits/${edit.id}/tracks/production`, { track: 'production', releases: [live, draft] });
    assert(updated.releases?.some(r => r.status === 'completed' && r.versionCodes?.includes('16')));
    assert(updated.releases?.some(r => r.status === 'draft' && r.versionCodes?.includes('18')));
    await api('POST', `/edits/${edit.id}:commit?changesInReviewBehavior=ERROR_IF_IN_REVIEW`, {});
    committed = true;
    const receipt = { at: new Date().toISOString(), package: PACKAGE, track: 'production', versionCode: 18, status: 'draft', version16Preserved: true, version17DraftSuperseded: true, submittedForReview: false, aabSha256 };
    fs.writeFileSync(RECEIPT, JSON.stringify(receipt, null, 2));
    console.log(JSON.stringify(receipt));
  } finally { if (!committed) await api('DELETE', `/edits/${edit.id}`).catch(() => {}); }
}
main().catch(error => { console.error(error.message); process.exitCode = 2; });
