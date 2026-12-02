/* Selective additive migrations; never runs migrate deploy/db push/reset. */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { parseEnv } = require('node:util');
const { PrismaClient } = require('@prisma/client');
const root = path.resolve(__dirname, '..');
Object.assign(process.env, parseEnv(fs.readFileSync(path.join(root, '.env'), 'utf8')));
const prisma = new PrismaClient();
const baseline = '20261202120000_admin_team_rbac_audit';
const migration = '20261202140000_admin_notifications';
const suppression = '20261202150000_admin_notifications_suppression';
const sql = name => fs.readFileSync(path.join(root, 'prisma/migrations', name, 'migration.sql'), 'utf8');
const cli = require.resolve('prisma/build/index.js');

function run(args, input) {
  const result = spawnSync(process.execPath, [cli, ...args], { cwd: root, input, encoding: 'utf8', env: process.env, timeout: 90_000 });
  // Prisma CLI diagnostics omit credentials; redact URLs defensively.
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.replace(/postgres(?:ql)?:\/\/\S+/g, '[DATABASE_URL]');
  console.log(output.trim());
  if (result.status !== 0) throw new Error(`Prisma command failed (${result.status})`);
}

(async () => {
  const mode = process.argv[2];
  if (!['baseline', 'validate', 'apply', 'status', 'security', 'suppression'].includes(mode)) throw new Error('Expected baseline|validate|apply|status|security|suppression');
  const history = await prisma.$queryRaw`SELECT migration_name, finished_at, rolled_back_at FROM public._prisma_migrations ORDER BY started_at`;
  const applied = name => history.some(row => row.migration_name === name && row.finished_at && !row.rolled_back_at);
  if (mode === 'suppression' && !applied(suppression)) {
    if (!applied(migration)) throw new Error('Notification migration not applied');
    const fixture = fs.readFileSync(path.join(root, 'tests/sql/admin-notifications-transaction.sql'), 'utf8');
    run(['db', 'execute', '--stdin', '--schema', 'prisma/schema.prisma'], `BEGIN;\n${sql(suppression)}\n${fixture}\nROLLBACK;`);
    run(['db', 'execute', '--stdin', '--schema', 'prisma/schema.prisma'], `BEGIN;\n${sql(suppression)}\nCOMMIT;`);
    run(['migrate', 'resolve', '--applied', suppression]);
    console.log('PASS: suppression/re-enable fixtures rolled back; additive correction applied.');
  }
  if (mode === 'baseline') {
    if (!applied(baseline)) {
      run(['db', 'execute', '--stdin', '--schema', 'prisma/schema.prisma'], sql(baseline));
      run(['migrate', 'resolve', '--applied', baseline]);
    }
  }
  if (mode === 'validate') {
    if (!applied(baseline)) throw new Error('Apply the additive RBAC baseline first (new enum values require a committed transaction).');
    if (applied(migration)) throw new Error('Migration already applied; use the separately rolled back fixtures only.');
    const fixture = fs.readFileSync(path.join(root, 'tests/sql/admin-notifications-transaction.sql'), 'utf8');
    run(['db', 'execute', '--stdin', '--schema', 'prisma/schema.prisma'], `BEGIN;\n${sql(migration)}\n${fixture}\nROLLBACK;`);
    const tables = await prisma.$queryRaw`SELECT to_regclass('public.admin_notifications')::text AS name`;
    if (tables[0]?.name) throw new Error('Rollback verification failed');
    console.log('PASS: migration + SQL fixtures rolled back; no notification tables or test records persisted.');
  }
  if (mode === 'apply' && !applied(migration)) {
    if (!applied(baseline)) throw new Error('RBAC migration not applied');
    run(['db', 'execute', '--stdin', '--schema', 'prisma/schema.prisma'], `BEGIN;\n${sql(migration)}\nCOMMIT;`);
    run(['migrate', 'resolve', '--applied', migration]);
  }
  if (mode === 'status') {
    console.log(JSON.stringify(await prisma.$queryRaw`SELECT tablename,rowsecurity FROM pg_tables WHERE schemaname='public' AND tablename LIKE 'admin%' ORDER BY tablename`));
    console.log(JSON.stringify(await prisma.$queryRaw`SELECT migration_name,finished_at FROM _prisma_migrations WHERE migration_name IN (${baseline},${migration})`));
  }
  if (mode === 'security') {
    const tables = await prisma.$queryRaw`SELECT tablename,rowsecurity FROM pg_tables WHERE schemaname='public' AND tablename LIKE 'admin%' ORDER BY tablename`;
    const grants = await prisma.$queryRaw`SELECT table_name,grantee,privilege_type FROM information_schema.role_table_grants WHERE table_schema='public' AND table_name LIKE 'admin%' AND grantee IN ('anon','authenticated')`;
    const functions = await prisma.$queryRaw`SELECT p.proname,p.prosecdef,p.proconfig,has_function_privilege('anon',p.oid,'EXECUTE') AS anon_execute,has_function_privilege('authenticated',p.oid,'EXECUTE') AS authenticated_execute FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='ka_admin_private'`;
    console.log(JSON.stringify({tables,grants,functions}));
    if (tables.some(row=>!row.rowsecurity) || grants.length || functions.some(row=>row.proname!=='ka_admin_realtime_allowed' && (row.anon_execute||row.authenticated_execute))) throw new Error('Security checks failed');
    console.log('PASS: administrative RLS enabled; no client table grants; privileged functions not executable by client roles.');
  }
})().catch(error => { console.error(error.code ?? error.message); process.exitCode = 1; }).finally(() => prisma.$disconnect());
