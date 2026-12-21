// Send the existing signed v18 draft to the official production review.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { client } = require('./official-google-play.cjs');
const { context } = require('../../backend/scripts/adult-commercial-context.cjs');

const ROOT = path.resolve(__dirname, '../..');
const RECEIPT = path.join(ROOT, 'artifacts/home-adult-shortcut/google-play-v18-submission.json');
const REVIEWER = 'google-play-reviewer@kabijoux.com.br';

async function reviewerReady() {
  const { db } = context();
  try {
    const account = await db.customer.findUnique({ where: { email: REVIEWER }, select: { id: true, name: true, active: true, authUserId: true, ageVerification: { select: { status: true } } } });
    assert(account?.id === 'cmw1x6hd80004fshine18938c' && account.name === 'KA Bijoux Google Play Reviewer' && account.active && account.authUserId, 'Official reviewer account changed');
    assert(!['UNDERAGE', 'REVOKED'].includes(account.ageVerification?.status), 'Reviewer account is ineligible');
    const auth = await db.$queryRaw`SELECT email_confirmed_at IS NOT NULL AS confirmed, encrypted_password IS NOT NULL AND encrypted_password <> '' AS password_set, (banned_until IS NOT NULL AND banned_until > now()) AS banned FROM auth.users WHERE id=${account.authUserId}::uuid`;
    assert(auth.length === 1 && auth[0].confirmed && auth[0].password_set && !auth[0].banned, 'Reviewer login is not ready');
    return { customerId: account.id, demoOnly: true, diditStatus: account.ageVerification?.status ?? 'UNVERIFIED' };
  } finally { await db.$disconnect(); }
}

async function main() {
  assert(!fs.existsSync(RECEIPT), 'Submission receipt exists; inspect status before retrying');
  const draftReceipt = JSON.parse(fs.readFileSync(path.join(ROOT, 'artifacts/home-adult-shortcut/google-play-v18-draft.json'), 'utf8'));
  assert.equal(draftReceipt.versionCode, 18);
  const backendReceipt = JSON.parse(fs.readFileSync(path.join(ROOT, 'artifacts/home-adult-shortcut/android-v17-backend-deployment.json'), 'utf8'));
  assert(backendReceipt.promoted && backendReceipt.overlay.includes('backend/lib/google-play-review-demo.ts'), 'Review demo backend is not published');
  const reviewer = await reviewerReady();
  const api = await client();
  const edit = await api('POST', 'edits', {});
  let committed = false;
  try {
    const track = await api('GET', `edits/${edit.id}/tracks/production`);
    assert.equal(track.track, 'production');
    const draft = track.releases?.find(r => r.status === 'draft' && r.versionCodes?.length === 1 && r.versionCodes[0] === '18');
    const live = track.releases?.find(r => r.status === 'completed' && r.versionCodes?.includes('16'));
    assert(draft && live && track.releases.length === 2, 'Production track changed; inspect before submitting');
    assert(draft.releaseNotes?.some(n => n.language === 'pt-BR' && n.text.includes('Sex Shop +18') && n.text.includes('demonstração')), 'Release notes must disclose adult and demo access');
    // The production track accepts only one completed release. Google Play keeps
    // the currently published version serving while the new release is reviewed.
    await api('PUT', `edits/${edit.id}/tracks/production`, { track: 'production', releases: [{ ...draft, status: 'completed' }] });
    // Google Play reports other app changes already in review. Its documented
    // behavior cancels that pending review and submits all changes together,
    // while the published v16 release remains available to users.
    await api('POST', `edits/${edit.id}:commit?changesInReviewBehavior=CANCEL_IN_REVIEW_AND_SUBMIT`, {});
    committed = true;
    const receipt = { at: new Date().toISOString(), package: 'com.kabijoux.app', track: 'production', versionCode: 18, apiReleaseStatus: 'completed', reviewer, consoleReviewStatus: 'requires readback' };
    fs.writeFileSync(RECEIPT, JSON.stringify(receipt, null, 2));
    console.log(JSON.stringify(receipt));
  } finally { if (!committed) await api('DELETE', `edits/${edit.id}`).catch(() => {}); }
}
main().catch(error => { console.error(error.message); process.exitCode = 2; });
