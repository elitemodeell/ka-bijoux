// Controlled proof: disposable administrators only; no customers, real passwords or charges.
const fs = require('node:fs');
const { parseEnv } = require('node:util');
const { randomUUID, randomBytes, createHash } = require('node:crypto');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
Object.assign(process.env, parseEnv(fs.readFileSync('.env', 'utf8')));
const prisma = new PrismaClient();
const origin = 'https://kabijoux.com.br';
const prefix = `admin-password-proof-${randomUUID()}`;
const ownerId = `${prefix}-owner`;
const ownerEmail = `${ownerId}@example.invalid`;
const ownerPassword = `Ka!${randomBytes(20).toString('base64url')}`;
let staffId;
const report = { checks: [], emailAccepted: null };
function check(name, condition) { if (!condition) throw Error(name); report.checks.push(name); }
async function call(path, { method = 'GET', body, cookie } = {}) {
  const response = await fetch(`${origin}${path}`, { method, redirect: 'manual', headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(30000) });
  const text = await response.text(); let json; try { json = JSON.parse(text); } catch {}
  return { status: response.status, response, json, text, cookie: response.headers.get('set-cookie')?.split(';')[0] };
}
const login = (email, password) => call('/api/auth/admin/login', { method: 'POST', body: { email, password } });
const change = (cookie, body) => call('/api/admin/account/password', { method: 'POST', cookie, body });
const reset = body => call('/api/auth/admin/reset-password', { method: 'POST', body });
(async () => {
  check('safe test mailbox not already an admin', await prisma.admin.count({ where: { email: 'delivered@resend.dev' } }) === 0);
  await prisma.admin.create({ data: { id: ownerId, email: ownerEmail, name: 'TESTE password owner', password: await bcrypt.hash(ownerPassword, 12), role: 'SUPER_ADMIN' } });
  const owner = await login(ownerEmail, ownerPassword); check('owner login', owner.status === 200);
  const permissions = ['dashboard.view', 'orders.view'];
  const created = await call('/api/admin/team', { method: 'POST', cookie: owner.cookie, body: { name: 'TESTE password employee', email: 'delivered@resend.dev', role: 'EMPLOYEE', permissions } });
  check('existing team creation issues temporary password', created.status === 201); staffId = created.json.data.member.id;
  const temporaryPassword = created.json.data.temporaryPassword;
  const employee = await login('delivered@resend.dev', temporaryPassword);
  check('temporary login flagged mandatory', employee.status === 200 && employee.json.data.admin.mustChangePassword === true);
  const dashboard = await call('/admin/dashboard', { cookie: employee.cookie });
  check('direct page redirected to own account', dashboard.status === 307 && dashboard.response.headers.get('location')?.endsWith('/admin/minha-conta'));
  const business = await call('/api/admin/dashboard', { cookie: employee.cookie });
  check('business API denied until password changed', business.status >= 400);
  check('own account accessible without management permissions', (await call('/admin/minha-conta', { cookie: employee.cookie })).status === 200);
  const personalPassword = `Pessoal!${randomBytes(20).toString('base64url')}`;
  const body = { currentPassword: temporaryPassword, newPassword: personalPassword, confirmPassword: personalPassword };
  check('incorrect current password rejected', (await change(employee.cookie, { ...body, currentPassword: 'wrong-password' })).status === 422);
  check('account injection rejected', (await change(employee.cookie, { ...body, id: ownerId })).status === 422);
  check('confirmation mismatch rejected', (await change(employee.cookie, { ...body, confirmPassword: 'not-the-same' })).status === 422);
  check('employee changes own password', (await change(employee.cookie, body)).status === 200);
  check('previous session invalidated', (await call('/api/admin/me', { cookie: employee.cookie })).status === 401);
  check('temporary password no longer accepted', (await login('delivered@resend.dev', temporaryPassword)).status === 401);
  const personal = await login('delivered@resend.dev', personalPassword);
  check('personal password restores access', personal.status === 200 && personal.json.data.admin.mustChangePassword === false);
  const after = await prisma.admin.findUnique({ where: { id: staffId }, select: { role: true, permissions: true } });
  check('role and permissions unchanged', after.role === 'EMPLOYEE' && JSON.stringify(after.permissions) === JSON.stringify(permissions));
  check('own password does not grant team management', (await call('/api/admin/team', { cookie: personal.cookie })).status === 403);
  const forgotten = await call('/api/auth/admin/forgot-password', { method: 'POST', body: { email: 'delivered@resend.dev' } });
  const unknown = await call('/api/auth/admin/forgot-password', { method: 'POST', body: { email: `${prefix}@example.invalid` } });
  check('recovery response does not enumerate accounts', forgotten.status === 202 && unknown.status === 202 && forgotten.text === unknown.text);
  let audit;
  for (let i = 0; i < 15; i++) {
    audit = await prisma.adminAuditLog.findFirst({ where: { resourceId: staffId, action: { in: ['admin.password_recovery_email_sent', 'admin.password_recovery_email_failed'] } }, orderBy: { createdAt: 'desc' }, select: { action: true, metadata: true } });
    if (audit) break;
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  check('recovery email accepted by existing Resend', audit?.action === 'admin.password_recovery_email_sent'); report.emailAccepted = audit.metadata;
  const issued = await prisma.admin.findUnique({ where: { id: staffId }, select: { passwordResetTokenHash: true, passwordResetExpiresAt: true, sessionVersion: true } });
  check('only hashed expiring recovery token stored', /^[a-f0-9]{64}$/.test(issued.passwordResetTokenHash) && issued.passwordResetExpiresAt > new Date());
  // We do not read the real mailbox. Redeem a controlled token for this test account;
  // unit tests independently verify that the emailed fragment matches the stored hash.
  const token = randomBytes(32).toString('base64url');
  const recoveredPassword = `Recuperada!${randomBytes(20).toString('base64url')}`;
  await prisma.admin.update({ where: { id: staffId }, data: { passwordResetTokenHash: createHash('sha256').update(token).digest('hex'), passwordResetExpiresAt: new Date(Date.now() + 1800000), passwordResetSessionVersion: issued.sessionVersion } });
  const resetBody = { token, newPassword: recoveredPassword, confirmPassword: recoveredPassword };
  check('controlled recovery link changes password', (await reset(resetBody)).status === 200);
  check('recovery link cannot be reused', (await reset(resetBody)).status === 400);
  check('recovery revokes previous personal session', (await call('/api/admin/me', { cookie: personal.cookie })).status === 401);
  check('recovered password logs in without mandatory temporary change', (await login('delivered@resend.dev', recoveredPassword)).json?.data?.admin?.mustChangePassword === false);
  const adminReset = await call(`/api/admin/team/${staffId}`, { method: 'PATCH', cookie: owner.cookie, body: { resetPassword: true } });
  check('team reset again enforces first change', adminReset.status === 200 && (await login('delivered@resend.dev', adminReset.json.data.temporaryPassword)).json?.data?.admin?.mustChangePassword === true);
  const count = await prisma.admin.count({ where: { id: ownerId, role: 'SUPER_ADMIN', email: ownerEmail } });
  check('owner account unaffected by employee flow', count === 1);
  report.completedAt = new Date().toISOString(); console.log(JSON.stringify(report, null, 2));
})().catch(error => { report.failure = error.message; console.error(JSON.stringify(report, null, 2)); process.exitCode = 1; }).finally(async () => {
  for (const id of [staffId, ownerId].filter(Boolean)) {
    await prisma.adminNotification.deleteMany({ where: { adminId: id } });
    await prisma.adminNotificationPreference.deleteMany({ where: { adminId: id } });
    await prisma.adminRealtimeTicket.deleteMany({ where: { adminId: id } });
    await prisma.adminPushSubscription.deleteMany({ where: { adminId: id } });
    await prisma.admin.deleteMany({ where: { id, email: id === ownerId ? ownerEmail : 'delivered@resend.dev' } });
  }
  await prisma.$disconnect();
});
