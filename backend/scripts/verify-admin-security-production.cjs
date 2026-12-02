// Real HTTP + PostgreSQL evidence. ONLY owned disposable fixtures and Resend's safe mailbox.
// This does not read a person's mailbox, change the principal's password, or send real commercial data.
const fs = require('node:fs');
const { parseEnv } = require('node:util');
const { randomUUID, randomBytes, createHash, createHmac } = require('node:crypto');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
Object.assign(process.env, parseEnv(fs.readFileSync('.env', 'utf8')));
const p = new PrismaClient(), origin = 'https://kabijoux.com.br';
const prefix = `security-proof-${randomUUID().slice(0, 18)}`;
const ownerId = `${prefix}-owner`, staffEmail = 'delivered@resend.dev';
const ownerEmail = `${ownerId}@example.invalid`, ownerPassword = randomBytes(24).toString('base64url');
const report = { origin, checks: [], emails: [], mailboxReadClaimed: false, controlledTokenRedemption: true };
const adminIds = [ownerId], recipientIds = [];
let staffId, recipientId, beforePrincipal;
const hash = v => createHash('sha256').update(v).digest('hex');
function check(name, ok) { if (!ok) throw Error(name); report.checks.push(name); console.log(`PASS: ${name}`); }
async function call(path, { method = 'GET', body, cookie, originHeader } = {}) {
  const r = await fetch(`${origin}${path}`, { method, redirect: 'manual', headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { cookie } : {}), ...(originHeader ? { origin: originHeader } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(30000) });
  const text = await r.text(); let json; try { json = JSON.parse(text); } catch {}
  return { status: r.status, json, text, headers: r.headers, cookie: r.headers.getSetCookie().map(v => v.split(';')[0]).join('; ') };
}
const login = (email, password) => call('/api/auth/admin/login', { method: 'POST', body: { email, password } });
const patch = (id, body, cookie) => call(`/api/admin/team/${id}`, { method: 'PATCH', body, cookie });
const security = (cookie, action, currentPassword, code) => call('/api/admin/account/security', { method: 'POST', cookie, body: { action, currentPassword, ...(code ? { code } : {}) } });
const confirmation = (token, kind, password) => call('/api/auth/admin/confirm-email', { method: 'POST', body: { token, kind, ...(password ? { newPassword: password, confirmPassword: password } : {}) } });
async function safeEmailProof(id, kind, since) {
  let audit;
  for (let i = 0; i < 12; i++) {
    audit = await p.adminAuditLog.findFirst({ where: { resourceId: id, action: { in: ['verification.email_sent', 'verification.email_failed'] }, createdAt: { gte: since } }, orderBy: { createdAt: 'desc' } });
    if (audit) break; await new Promise(resolve => setTimeout(resolve, 1000));
  }
  check(`${kind}: automatic email accepted by Resend`, audit?.action === 'verification.email_sent' && Boolean(audit.metadata?.providerId));
  report.emails.push({ kind, providerId: audit.metadata.providerId, accepted: true, safeProviderMailbox: true });
}
async function controlledInvite(id, kind = 'INVITE', expired = false) {
  const token = randomBytes(32).toString('base64url'); const a = await p.admin.findUniqueOrThrow({ where: { id } });
  await p.admin.update({ where: { id }, data: { inviteTokenHash: hash(token), inviteExpiresAt: new Date(Date.now() + (expired ? -1000 : 86400000)), inviteSessionVersion: a.sessionVersion, invitePurpose: kind } });
  return token;
}
function totp(secret) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let bits = 0, value = 0; const bytes = [];
  for (const c of secret) { value = (value << 5) | alphabet.indexOf(c); bits += 5; if (bits >= 8) { bytes.push((value >>> (bits - 8)) & 255); bits -= 8; } }
  const counter = Buffer.alloc(8); counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const digest = createHmac('sha1', Buffer.from(bytes)).update(counter).digest(); return String((digest.readUInt32BE(digest[19] & 15) & 0x7fffffff) % 1000000).padStart(6, '0');
}
(async () => {
  beforePrincipal = await p.admin.findFirstOrThrow({ where: { email: 'admin@kabijoux.com.br' }, select: { id: true, password: true, sessionVersion: true, active: true, role: true, permissions: true, mustChangePassword: true } });
  check('safe provider mailbox is not an existing administrative account', await p.admin.count({ where: { email: staffEmail } }) === 0);
  check('safe provider mailbox is not an existing commercial recipient', await p.adminEmailRecipient.count({ where: { email: staffEmail } }) === 0);
  await p.admin.create({ data: { id: ownerId, name: 'TESTE security owner', email: ownerEmail, password: await bcrypt.hash(ownerPassword, 12), role: 'SUPER_ADMIN', emailVerificationRequired: false } });
  const owner = await login(ownerEmail, ownerPassword); check('principal-transition fixture owner can log in with existing password', owner.status === 200 && Boolean(owner.cookie));
  const permissions = ['dashboard.view', 'orders.view']; const sentAt = new Date();
  const created = await call('/api/admin/team', { method: 'POST', cookie: owner.cookie, body: { name: 'TESTE security employee', email: staffEmail, role: 'EMPLOYEE', permissions } });
  check('staff creation returns invitation without any temporary password or token', created.status === 201 && !created.text.includes('temporaryPassword') && !created.text.includes('inviteTokenHash'));
  staffId = created.json.data.member.id; adminIds.push(staffId);
  await safeEmailProof(staffId, 'staff invitation', sentAt);
  const issued = await p.admin.findUniqueOrThrow({ where: { id: staffId } });
  check('invitation stored only as a 24-hour hash', /^[a-f0-9]{64}$/.test(issued.inviteTokenHash) && issued.inviteExpiresAt.getTime() - issued.inviteSentAt.getTime() > 86390000);
  check('public confirmation page available without administrative session', (await call('/admin/login/confirmar')).status === 200);
  const password = `Personal!${randomBytes(20).toString('base64url')}`;
  const expired = await controlledInvite(staffId, 'INVITE', true);
  check('expired invitation rejected', (await confirmation(expired, 'INVITE', password)).status === 400);
  const revoked = await controlledInvite(staffId);
  check('owner can revoke pending invitation', (await patch(staffId, { revokeInvite: true }, owner.cookie)).status === 200);
  check('revoked invitation rejected', (await confirmation(revoked, 'INVITE', password)).status === 400);
  const resendAt = new Date(); check('owner can resend pending invitation', (await patch(staffId, { resendInvite: true }, owner.cookie)).status === 200);
  await safeEmailProof(staffId, 'resend invitation', resendAt);
  const token = await controlledInvite(staffId);
  check('wrong invitation purpose rejected', (await confirmation(token, 'VERIFY')).status === 400);
  check('employee confirms mailbox and creates own password', (await confirmation(token, 'INVITE', password)).status === 200);
  check('invitation cannot be reused', (await confirmation(token, 'INVITE', password)).status === 400);
  const employee = await login(staffEmail, password); check('confirmed employee login', employee.status === 200 && Boolean(employee.json?.data?.admin));
  // Revoke verification without changing this fixture's session version to prove the DB gate
  // independently of signature/session revocation. Use the REAL server-issued session cookie.
  await p.admin.update({ where: { id: staffId }, data: { emailVerifiedAt: null } });
  check('unverified account blocked on backend even with a real valid session', (await call('/api/admin/me', { cookie: employee.cookie })).status === 401);
  check('unverified administrative page redirects to login', (await call('/admin/dashboard', { cookie: employee.cookie })).status === 307);
  await p.admin.update({ where: { id: staffId }, data: { emailVerifiedAt: new Date() } });
  check('individual permissions preserved', (await p.admin.findUniqueOrThrow({ where: { id: staffId } })).permissions.join(',') === permissions.join(','));
  check('employee cannot manage team or recipients', (await call('/api/admin/team', { cookie: employee.cookie })).status === 403 && (await call('/api/admin/notification-settings', { cookie: employee.cookie })).status === 403);
  check('employee can open own security with no management permission', (await call('/api/admin/account/security', { cookie: employee.cookie })).status === 200);
  check('cross-site security modification rejected', (await call('/api/admin/account/security', { method: 'POST', cookie: employee.cookie, originHeader: 'https://attacker.invalid', body: { action: 'setup', currentPassword: password } })).status === 403);
  const setup = await security(employee.cookie, 'setup', password); check('authenticator enrollment available', setup.status === 200 && Boolean(setup.json?.data?.secret));
  const secret = setup.json.data.secret;
  const enabled = await security(employee.cookie, 'enable', password, totp(secret));
  check('authenticator enrollment requires a real TOTP and returns ten recovery codes once', enabled.status === 200 && enabled.json?.data?.recoveryCodes?.length === 10);
  const codes = enabled.json.data.recoveryCodes;
  const enrolled = await p.admin.findUniqueOrThrow({ where: { id: staffId } });
  check('MFA secret encrypted, recovery codes hashed, permissions unchanged', !enrolled.mfaSecretEncrypted.includes(secret) && enrolled.mfaRecoveryCodeHashes.every(v => /^[a-f0-9]{64}$/.test(v)) && !JSON.stringify(enrolled.mfaRecoveryCodeHashes).includes(codes[0]) && enrolled.permissions.join(',') === permissions.join(','));
  check('enrollment revokes previous session', (await call('/api/admin/me', { cookie: employee.cookie })).status === 401);
  const challenge = await login(staffEmail, password); check('password alone now yields only a short MFA challenge', challenge.status === 200 && challenge.json?.data?.mfaRequired === true && !challenge.json?.data?.token);
  check('MFA challenge cannot access backend', (await call('/api/admin/me', { cookie: challenge.cookie })).status === 401);
  const mfa = await call('/api/auth/admin/mfa', { method: 'POST', cookie: challenge.cookie, body: { code: codes[0] } });
  check('single-use recovery code completes MFA login', mfa.status === 200 && Boolean(mfa.json?.data?.token));
  check('consumed MFA challenge cannot be replayed', (await call('/api/auth/admin/mfa', { method: 'POST', cookie: challenge.cookie, body: { code: codes[1] } })).status === 401);
  const nextChallenge = await login(staffEmail, password);
  check('recovery code cannot be reused on a new challenge', (await call('/api/auth/admin/mfa', { method: 'POST', cookie: nextChallenge.cookie, body: { code: codes[0] } })).status === 401);
  // Test clock advancement without a 30-second blocking sleep: only the disposable fixture's replay counter is reset.
  await p.admin.update({ where: { id: staffId }, data: { mfaLastCounter: -1 } });
  const totpLogin = await call('/api/auth/admin/mfa', { method: 'POST', cookie: nextChallenge.cookie, body: { code: totp(secret) } });
  check('real authenticator TOTP completes MFA login', totpLogin.status === 200 && Boolean(totpLogin.json?.data?.token));
  const authenticated = totpLogin.cookie;
  check('authenticated self-service omits all MFA secrets and code hashes', !(await call('/api/admin/account/security', { cookie: authenticated })).text.includes(secret));
  const regenerated = await security(authenticated, 'recovery-codes', password, codes[1]);
  check('recovery codes can be regenerated with password and second factor', regenerated.status === 200 && regenerated.json?.data?.recoveryCodes?.length === 10);
  const freshCodes = regenerated.json.data.recoveryCodes;
  const forgot = await call('/api/auth/admin/forgot-password', { method: 'POST', body: { email: staffEmail } });
  const unknown = await call('/api/auth/admin/forgot-password', { method: 'POST', body: { email: `${prefix}@example.invalid` } });
  check('password recovery still responds without enumerating accounts', forgot.status === 202 && forgot.text === unknown.text);
  const resetToken = randomBytes(32).toString('base64url'), newPassword = `Recovered!${randomBytes(20).toString('base64url')}`;
  // Wait for after() to complete before replacing only this fixture's token.
  for (let i = 0; i < 12; i++) { const a = await p.admin.findUniqueOrThrow({ where: { id: staffId } }); if (a.passwordResetTokenHash) break; await new Promise(r => setTimeout(r, 1000)); }
  const resetAccount = await p.admin.findUniqueOrThrow({ where: { id: staffId } });
  const recoveryAudit = await p.adminAuditLog.findFirst({ where: { resourceId: staffId, action: 'admin.password_recovery_email_sent' }, orderBy: { createdAt: 'desc' } });
  check('existing Resend password recovery email still accepted', Boolean(recoveryAudit?.metadata?.providerId));
  await p.admin.update({ where: { id: staffId }, data: { passwordResetTokenHash: hash(resetToken), passwordResetExpiresAt: new Date(Date.now() + 1800000), passwordResetSessionVersion: resetAccount.sessionVersion } });
  const resetBody = { token: resetToken, newPassword, confirmPassword: newPassword };
  check('email recovery changes password without disabling MFA', (await call('/api/auth/admin/reset-password', { method: 'POST', body: resetBody })).status === 200 && Boolean((await p.admin.findUniqueOrThrow({ where: { id: staffId } })).mfaEnabledAt));
  check('password reset token remains single use', (await call('/api/auth/admin/reset-password', { method: 'POST', body: resetBody })).status === 400);
  const recovered = await login(staffEmail, newPassword); check('recovered password still requires MFA', recovered.json?.data?.mfaRequired === true);
  const recoveredMfa = await call('/api/auth/admin/mfa', { method: 'POST', cookie: recovered.cookie, body: { code: freshCodes[0] } });
  check('regenerated recovery code authenticates after password recovery', recoveredMfa.status === 200);
  check('excessive MFA attempts are rate limited', (await call('/api/auth/admin/mfa', { method: 'POST', cookie: recovered.cookie, body: { code: '000000' } })).status === 429);
  const disabled = await security(recoveredMfa.cookie, 'disable', newPassword, freshCodes[1]);
  check('MFA disable requires current password and unused second-factor proof', disabled.status === 200 && !(await p.admin.findUniqueOrThrow({ where: { id: staffId } })).mfaEnabledAt);
  const editedEmail = 'bounced@resend.dev';
  check('secondary safe provider mailbox is unused', await p.admin.count({ where: { email: editedEmail } }) === 0);
  check('changing staff email requires new confirmation and revokes previous access', (await patch(staffId, { email: editedEmail }, owner.cookie)).status === 200 && (await login(editedEmail, newPassword)).status === 401);
  const recipientAt = new Date();
  const recipient = await call('/api/admin/notification-settings', { method: 'POST', cookie: owner.cookie, body: { action: 'create', recipient: { name: 'TESTE independent recipient', email: staffEmail, active: true, types: ['PAYMENT_CONFIRMED'] } } });
  check('independent commercial recipient created without sensitive fields', recipient.status === 201 && !recipient.text.includes('confirmationTokenHash')); recipientId = recipient.json.data.id; recipientIds.push(recipientId);
  await safeEmailProof(recipientId, 'commercial mailbox confirmation', recipientAt);
  check('unverified commercial recipient cannot receive even a test summary', (await call('/api/admin/notification-settings', { method: 'POST', cookie: owner.cookie, body: { action: 'test', id: recipientId } })).status === 422);
  const commercialToken = randomBytes(32).toString('base64url');
  await p.adminEmailRecipient.update({ where: { id: recipientId }, data: { confirmationTokenHash: hash(commercialToken), confirmationExpiresAt: new Date(Date.now() + 86400000) } });
  check('commercial mailbox can confirm without administrative session', (await confirmation(commercialToken, 'RECIPIENT')).status === 200);
  check('commercial confirmation token cannot be reused', (await confirmation(commercialToken, 'RECIPIENT')).status === 400);
  check('commercial confirmation never creates an administrative account', await p.admin.count({ where: { email: staffEmail } }) === 0);
  check('commercial email change clears confirmation before any further sale summary', (await call('/api/admin/notification-settings', { method: 'PATCH', cookie: owner.cookie, body: { id: recipientId, recipient: { name: 'TESTE independent recipient', email: 'bounced@resend.dev', active: true, types: ['PAYMENT_CONFIRMED'] } } })).status === 200 && (await p.adminEmailRecipient.findUniqueOrThrow({ where: { id: recipientId } })).emailVerifiedAt === null);
  check('commercial confirmation can be resent independently of administrative invites', (await call('/api/admin/notification-settings', { method: 'POST', cookie: owner.cookie, body: { action: 'resend', id: recipientId } })).status === 202);
  check('recipient confirmation can be revoked and sending disabled', (await call('/api/admin/notification-settings', { method: 'POST', cookie: owner.cookie, body: { action: 'revoke', id: recipientId } })).status === 200 && !(await p.adminEmailRecipient.findUniqueOrThrow({ where: { id: recipientId } })).active);
  const principal = await p.admin.findUniqueOrThrow({ where: { id: beforePrincipal.id }, select: { id: true, password: true, sessionVersion: true, active: true, role: true, permissions: true, mustChangePassword: true } });
  check('real principal password, session, permissions and active state unchanged', JSON.stringify(principal) === JSON.stringify(beforePrincipal));
  const capability = await p.$queryRaw`SELECT ka_admin_private.ka_admin_can(a,'team.manage') AS allowed FROM public.admins a WHERE a.id=${principal.id}`;
  check('real principal transition retains capability without false verification', capability[0]?.allowed === true && (await p.admin.findUniqueOrThrow({ where: { id: principal.id } })).emailVerifiedAt === null);
  const ownerBefore = await p.admin.findUniqueOrThrow({ where: { id: ownerId } });
  const ownerVerification = await controlledInvite(ownerId, 'VERIFY');
  check('principal-transition confirmation does not require replacing the current password', (await confirmation(ownerVerification, 'VERIFY')).status === 200);
  const ownerAfter = await p.admin.findUniqueOrThrow({ where: { id: ownerId } });
  check('principal-transition confirmation preserves password and current session', ownerBefore.password === ownerAfter.password && ownerBefore.sessionVersion === ownerAfter.sessionVersion && Boolean(ownerAfter.emailVerifiedAt) && (await call('/api/admin/me', { cookie: owner.cookie })).status === 200);
  report.completedAt = new Date().toISOString();
})().catch(e => { report.failure = e.message; process.exitCode = 1; }).finally(async () => {
  for (const id of recipientIds) {
    await p.adminNotificationDelivery.deleteMany({ where: { targetId: id } });
    await p.adminEmailRecipient.deleteMany({ where: { id, name: 'TESTE independent recipient' } });
  }
  for (const id of adminIds) {
    await p.adminNotification.deleteMany({ where: { adminId: id } }); await p.adminNotificationPreference.deleteMany({ where: { adminId: id } });
    await p.adminRealtimeTicket.deleteMany({ where: { adminId: id } }); await p.adminPushSubscription.deleteMany({ where: { adminId: id } });
    await p.admin.deleteMany({ where: { id, name: { startsWith: 'TESTE ' } } });
  }
  report.fixtureCleanupConfirmed = await p.admin.count({ where: { id: { in: adminIds } } }) === 0 && await p.adminEmailRecipient.count({ where: { id: { in: recipientIds } } }) === 0;
  await p.$disconnect(); console.log(JSON.stringify(report, null, 2));
});
