// Submit the existing official production draft only when the configured
// reviewer account can pass the server's age gate. No catalogue or auth bypass.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { client } = require('./official-google-play.cjs');
const { context } = require('../../backend/scripts/adult-commercial-context.cjs');

const ROOT = path.resolve(__dirname, '../..');
const RECEIPT = path.join(ROOT, 'artifacts/home-adult-shortcut/google-play-v17-submission.json');

async function reviewerReady(email) {
  assert(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email), 'Provide the reviewer email configured in Play Console');
  const { db } = context();
  try {
    const account = await db.customer.findUnique({ where: { email }, select: { id: true, name: true, active: true, authUserId: true, ageVerification: { select: { status: true, verifiedAt: true, validUntil: true, revokedAt: true } } } });
    assert(account?.name === 'KA Bijoux Google Play Reviewer' && account.active && account.authUserId, 'Reviewer customer account is not ready');
    const auth = await db.$queryRaw`SELECT email_confirmed_at IS NOT NULL AS confirmed, encrypted_password IS NOT NULL AND encrypted_password <> '' AS password_set, (banned_until IS NOT NULL AND banned_until > now()) AS banned FROM auth.users WHERE id=${account.authUserId}::uuid`;
    assert(auth.length === 1 && auth[0].confirmed && auth[0].password_set && !auth[0].banned, 'Reviewer login is not ready');
    const evidence = account.ageVerification;
    const now = Date.now();
    assert(evidence?.status === 'VERIFIED' && evidence.verifiedAt instanceof Date && evidence.verifiedAt.getTime() <= now && evidence.validUntil instanceof Date && evidence.validUntil.getTime() > now && !evidence.revokedAt, 'Reviewer account lacks current Didit approval');
    return { customerId: account.id, verifiedUntil: evidence.validUntil.toISOString() };
  } finally { await db.$disconnect(); }
}

async function main() {
  assert(!fs.existsSync(RECEIPT), 'Submission receipt already exists; inspect status before retrying');
  const email = process.env.KA_PLAY_REVIEWER_EMAIL?.trim().toLowerCase();
  assert(email, 'KA_PLAY_REVIEWER_EMAIL is required');
  const reviewer = await reviewerReady(email);
  const api = await client();
  const edit = await api('POST', 'edits', {});
  let committed = false;
  try {
    const track = await api('GET', `edits/${edit.id}/tracks/production`);
    assert.equal(track.track, 'production');
    const draft = track.releases?.find(r => r.status === 'draft' && r.versionCodes?.length === 1 && r.versionCodes[0] === '17');
    const live = track.releases?.find(r => r.status === 'completed' && r.versionCodes?.includes('16'));
    assert(draft && live && track.releases.length === 2, 'Production track changed; inspect it before submitting');
    assert.equal(draft.name, '1.1.4 (17) - Sex Shop +18');
    assert(draft.releaseNotes?.some(n => n.language === 'pt-BR' && n.text.includes('Sex Shop +18')), 'Adult feature must be explicit in notes');
    const updated = await api('PUT', `edits/${edit.id}/tracks/production`, { track: 'production', releases: [{ ...draft, status: 'completed' }, live] });
    assert(updated.releases?.some(r => r.status === 'completed' && r.versionCodes?.includes('17')));
    assert(updated.releases?.some(r => r.status === 'completed' && r.versionCodes?.includes('16')));
    // Never cancel or supersede another review started from Play Console.
    await api('POST', `edits/${edit.id}:commit?changesInReviewBehavior=ERROR_IF_IN_REVIEW`, {});
    committed = true;
    const receipt = { at: new Date().toISOString(), package: 'com.kabijoux.app', track: 'production', versionCode: 17, apiReleaseStatus: 'completed', reviewerCustomerId: reviewer.customerId, reviewerVerifiedUntil: reviewer.verifiedUntil, consoleReviewStatus: 'must be checked after commit' };
    fs.writeFileSync(RECEIPT, JSON.stringify(receipt, null, 2));
    console.log(JSON.stringify(receipt));
  } finally { if (!committed) await api('DELETE', `edits/${edit.id}`).catch(() => {}); }
}

main().catch(error => { console.error(error.message); process.exitCode = 2; });
