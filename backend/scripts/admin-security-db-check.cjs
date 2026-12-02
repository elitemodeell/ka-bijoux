// Selective additive migration. No reset, push, baseline rewriting or unrelated migrations.
const fs = require('node:fs');
const path = require('node:path');
const { parseEnv } = require('node:util');
const { spawnSync } = require('node:child_process');
const { PrismaClient } = require('@prisma/client');
const root = path.resolve(__dirname, '..');
Object.assign(process.env, parseEnv(fs.readFileSync(path.join(root, '.env'), 'utf8')));
const p = new PrismaClient();
const migration = '20261202190000_admin_email_verification_mfa';
function run(args, input) {
  const r = spawnSync(process.execPath, [require.resolve('prisma/build/index.js'), ...args], { cwd: root, input, encoding: 'utf8', timeout: 90000, env: process.env });
  if (r.status !== 0) throw Error(`Prisma command failed: ${(r.stderr || r.stdout || '').replace(/postgres(?:ql)?:\/\/\S+/g, '[DATABASE_URL]')}`);
}
const preserved = () => p.admin.findMany({ orderBy: { id: 'asc' }, select: { id: true, password: true, role: true, permissions: true, active: true, sessionVersion: true, mustChangePassword: true } });
(async () => {
  const mode = process.argv[2]; if (!['validate', 'apply', 'status'].includes(mode)) throw Error('Use validate|apply|status');
  const rows = await p.$queryRaw`SELECT migration_name FROM public._prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL`;
  if (!rows.some(r => r.migration_name === '20261202170000_admin_password_self_service')) throw Error('Password self-service baseline missing');
  const applied = rows.some(r => r.migration_name === migration);
  const before = JSON.stringify(await preserved());
  const sql = fs.readFileSync(path.join(root, 'prisma/migrations', migration, 'migration.sql'), 'utf8');
  if (mode !== 'status') {
    const fixtures = ['admin-security-transaction.sql', 'admin-password-transaction.sql'].map(f => fs.readFileSync(path.join(root, 'tests/sql', f), 'utf8')).join('\n');
    run(['db', 'execute', '--stdin', '--schema', 'prisma/schema.prisma'], `BEGIN;\n${applied ? '' : sql}\n${fixtures}\nROLLBACK;`);
    console.log('PASS: real PostgreSQL transaction validates verified-only fanout, RBAC, MFA one-use, RLS/grants, password recovery CAS; fixtures rolled back.');
  }
  if (mode === 'apply' && !applied) {
    run(['db', 'execute', '--stdin', '--schema', 'prisma/schema.prisma'], `BEGIN;\n${sql}\nCOMMIT;`);
    run(['migrate', 'resolve', '--applied', migration]);
  }
  if (JSON.stringify(await preserved()) !== before) throw Error('Existing credentials, sessions or permissions changed');
  console.log('PASS: all existing passwords, roles, permissions, active flags and session versions unchanged.');
  if (mode === 'status' || mode === 'apply') {
    const owner = await p.admin.findFirst({ where: { email: 'admin@kabijoux.com.br' }, select: { active: true, role: true, emailVerificationRequired: true, emailVerifiedAt: true } });
    if (!owner?.active || (owner.emailVerificationRequired && !owner.emailVerifiedAt)) throw Error('Principal administrator transition protection failed');
    console.log(JSON.stringify({ migration, principalProtected: true, pendingStaff: await p.admin.count({ where: { active: true, emailVerificationRequired: true, emailVerifiedAt: null } }), pendingRecipients: await p.adminEmailRecipient.count({ where: { emailVerifiedAt: null } }) }));
  }
})().catch(e => { console.error(e.code || e.message); process.exitCode = 1; }).finally(() => p.$disconnect());
