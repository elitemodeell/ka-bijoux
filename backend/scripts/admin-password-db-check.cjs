// Selective additive migration, preserving unrelated migration drift.
const fs = require('node:fs');
const path = require('node:path');
const { parseEnv } = require('node:util');
const { spawnSync } = require('node:child_process');
const { PrismaClient } = require('@prisma/client');
const root = path.resolve(__dirname, '..');
Object.assign(process.env, parseEnv(fs.readFileSync(path.join(root, '.env'), 'utf8')));
const prisma = new PrismaClient();
const migration = '20261202170000_admin_password_self_service';
function run(args, input) {
  const result = spawnSync(process.execPath, [require.resolve('prisma/build/index.js'), ...args], { cwd: root, input, encoding: 'utf8', env: process.env, timeout: 90000 });
  console.log(`${result.stdout || ''}${result.stderr || ''}`.replace(/postgres(?:ql)?:\/\/\S+/g, '[DATABASE_URL]').trim());
  if (result.status !== 0) throw Error('Prisma command failed');
}
(async () => {
  const mode = process.argv[2];
  if (!['validate', 'apply', 'status'].includes(mode)) throw Error('Use validate|apply|status');
  const rows = await prisma.$queryRaw`SELECT migration_name FROM public._prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL`;
  if (!rows.some(row => row.migration_name === '20261202150000_admin_notifications_suppression')) throw Error('Administrative baseline missing');
  const applied = rows.some(row => row.migration_name === migration);
  const sql = fs.readFileSync(path.join(root, 'prisma/migrations', migration, 'migration.sql'), 'utf8');
  if (mode === 'validate' || (mode === 'apply' && !applied)) {
    const fixture = fs.readFileSync(path.join(root, 'tests/sql/admin-password-transaction.sql'), 'utf8');
    run(['db', 'execute', '--stdin', '--schema', 'prisma/schema.prisma'], `BEGIN;\n${applied ? '' : sql}\n${fixture}\nROLLBACK;`);
    const testRows = await prisma.admin.count({ where: { id: 'ka-password-transaction-proof' } });
    if (testRows) throw Error('Fixture rollback failed');
    console.log('PASS: password gate, SQL CAS replay prevention, privileges and unchanged permissions; all fixtures rolled back.');
  }
  if (mode === 'apply' && !applied) {
    run(['db', 'execute', '--stdin', '--schema', 'prisma/schema.prisma'], `BEGIN;\n${sql}\nCOMMIT;`);
    run(['migrate', 'resolve', '--applied', migration]);
  }
  if (mode === 'status' || mode === 'apply') {
    const security = await prisma.$queryRaw`SELECT rowsecurity, has_table_privilege('anon','public.admins','SELECT') AS anon_select, has_table_privilege('authenticated','public.admins','UPDATE') AS authenticated_update FROM pg_tables WHERE schemaname='public' AND tablename='admins'`;
    if (!security[0]?.rowsecurity || security[0].anon_select || security[0].authenticated_update) throw Error('Administrative table security failed');
    console.log(JSON.stringify({ migration, administrativeRlsAndGrants: security }));
  }
})().catch(error => { console.error(error.code || error.message); process.exitCode = 1; }).finally(() => prisma.$disconnect());
