// Explicit production smoke test with temporary, zero-value fixtures only.
// No payment provider is called and no device receives a push from this test.
const fs = require('node:fs');
const { parseEnv } = require('node:util');
const { randomUUID, randomBytes } = require('node:crypto');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const { createClient } = require('@supabase/supabase-js');
Object.assign(process.env, parseEnv(fs.readFileSync('.env', 'utf8')));
const prisma = new PrismaClient();
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const runId = `push-qa-${randomUUID()}`;
const customerIds = [runId + '-one', runId + '-two'];
const orderIds = ['RETIRADA', 'MOTOTAXI', 'CORREIOS'].map((type) => `${runId}-${type}`);
const adminId = runId + '-admin', authUsers = [];
const report = { startedAt: new Date().toISOString(), origin: 'https://kabijoux.com.br', checks: [],
  fixtureOrders: orderIds, realDeviceTest: false, pushMessagesSent: 0, paymentProviderCalls: 0, cleaned: false };
function check(label, condition) { assert.ok(condition, label); report.checks.push(label); }
async function request(route, { token, method = 'GET', body } = {}) {
  const response = await fetch(report.origin + route, { method, headers: {
    'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}),
    'User-Agent': 'KA-Bijoux-order-push-QA',
  }, ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(25_000) });
  const json = await response.json(); return { status: response.status, data: json.data };
}
async function clearAdminFixtureEvents(tx) {
  const events = await tx.adminNotificationEvent.findMany({ where: { orderId: { in: orderIds } }, select: { id: true } });
  const ids = events.map((event) => event.id);
  await tx.adminNotificationDelivery.deleteMany({ where: { eventId: { in: ids } } });
  await tx.adminNotification.deleteMany({ where: { eventId: { in: ids } } });
  await tx.adminNotificationEvent.deleteMany({ where: { id: { in: ids } } });
}

(async () => {
  const password = randomBytes(24).toString('base64url'), passwordHash = await bcrypt.hash(password, 12);
  try {
    const customerTokens = [];
    for (const id of customerIds) {
      const email = `${id}@example.invalid`;
      const created = await supabase.auth.admin.createUser({ email, password, email_confirm: true,
        app_metadata: { customer_id: id, is_test_account: true }, user_metadata: { full_name: 'TESTE TEMPORARIO PUSH' } });
      if (created.error || !created.data.user) throw Error('QA_AUTH_FIXTURE_CREATE_FAILED');
      authUsers.push(created.data.user.id);
      await prisma.customer.create({ data: { id, email, name: 'TESTE TEMPORARIO PUSH', passwordHash, authUserId: created.data.user.id } });
      const login = await request('/api/auth/login', { method: 'POST', body: { email, password } });
      check('customer test login ' + customerTokens.length, login.status === 200 && Boolean(login.data?.token));
      customerTokens.push(login.data.token);
    }
    await prisma.admin.create({ data: { id: adminId, email: `${adminId}@example.invalid`, name: 'TESTE TEMPORARIO PUSH', password: passwordHash,
      role: 'EMPLOYEE', permissions: ['orders.view', 'orders.update_status'], emailVerifiedAt: new Date() } });
    const login = await request('/api/auth/admin/login', { method: 'POST', body: { email: `${adminId}@example.invalid`, password } });
    check('authorized test panel login', login.status === 200 && Boolean(login.data?.token));
    const adminToken = login.data.token, [customerToken, otherToken] = customerTokens;

    // Remove only events for these new fixtures before transaction commit, so
    // the email/push worker cannot deliver administrative test notifications.
    await prisma.$transaction(async (tx) => {
      for (const [index, shippingType] of ['RETIRADA', 'MOTOTAXI', 'CORREIOS'].entries()) {
        await tx.order.create({ data: { id: orderIds[index], orderNumber: `TESTE-${runId.slice(8, 16)}-${shippingType}`,
          customerId: customerIds[0], status: 'PAGAMENTO_APROVADO', subtotal: 0, total: 0, shippingType,
          shippingEstimatedDays: index === 0 ? 0 : index === 1 ? 1 : 7, notes: 'TEMPORARY AUTOMATED QA - ZERO VALUE - NO CHARGE',
          payment: { create: { method: 'PIX', status: 'PAGO', amount: 0, environment: 'SANDBOX' } } } });
      }
      await tx.$executeRawUnsafe('SET CONSTRAINTS ka_admin_order_created IMMEDIATE');
      await clearAdminFixtureEvents(tx);
    }, { timeout: 20_000 });

    const deviceRoute = '/api/customers/me/push-token';
    check('device registration requires login', (await request(deviceRoute, { method: 'POST', body: { token: 'invalid' } })).status === 401);
    check('device token validation', (await request(deviceRoute, { token: customerToken, method: 'POST', body: { token: 'invalid' } })).status === 400);
    const token = `ExpoPushToken[${runId}]`;
    check('register device', (await request(deviceRoute, { token: customerToken, method: 'POST', body: { token } })).status === 200);
    check('register again is idempotent', (await request(deviceRoute, { token: customerToken, method: 'POST', body: { token } })).status === 200);
    check('one device registration persists', await prisma.customerPushDevice.count({ where: { token } }) === 1);
    check('device changes authenticated owner', (await request(deviceRoute, { token: otherToken, method: 'POST', body: { token } })).status === 200);
    await request(deviceRoute, { token: customerToken, method: 'DELETE', body: { token } });
    check('old owner cannot remove the reassigned device', (await prisma.customerPushDevice.findUnique({ where: { token } }))?.customerId === customerIds[1]);
    check('device logout removes registration', (await request(deviceRoute, { token: otherToken, method: 'DELETE', body: { token } })).status === 200);
    check('test device removed before any order update', await prisma.customerPushDevice.count({ where: { customerId: { in: customerIds } } }) === 0);

    for (const [index, dispatch] of ['PRONTO_PARA_RETIRADA', 'SAIU_PARA_ENTREGA', 'ENVIADO_CORREIOS'].entries()) {
      const route = `/api/orders/${orderIds[index]}`, statusRoute = route + '/status';
      check('other customer cannot read order ' + index, (await request(route, { token: otherToken })).status === 404);
      check('customer cannot act as panel ' + index, (await request(statusRoute, { token: customerToken, method: 'PATCH', body: { status: 'EM_SEPARACAO' } })).status === 401);
      const initial = await Promise.all([0, 1].map(() => request(statusRoute, { token: adminToken, method: 'PATCH', body: { status: 'EM_SEPARACAO' } })));
      check('concurrent preparation requests handled ' + index, initial.some((r) => r.status === 200) && initial.every((r) => [200, 409].includes(r.status)));
      check('concurrent requests persist one event ' + index, await prisma.orderStatusHistory.count({ where: { orderId: orderIds[index] } }) === 1);
      const wrong = dispatch === 'PRONTO_PARA_RETIRADA' ? 'SAIU_PARA_ENTREGA' : 'PRONTO_PARA_RETIRADA';
      check('delivery method enforced ' + index, (await request(statusRoute, { token: adminToken, method: 'PATCH', body: { status: wrong } })).status === 409);
      for (const status of [dispatch, 'ENTREGUE']) {
        check(`advance ${index} ${status}`, (await request(statusRoute, { token: adminToken, method: 'PATCH', body: {
          status, ...(status === 'ENVIADO_CORREIOS' ? { trackingCode: 'QA123456789BR' } : {}),
        } })).status === 200);
        check(`repeat ${index} ${status}`, (await request(statusRoute, { token: adminToken, method: 'PATCH', body: { status } })).status === 200);
      }
      const order = await request(route, { token: customerToken });
      check('current phase and full history ' + index, order.status === 200 && order.data.status === 'ENTREGUE' && order.data.statusHistory.length === 3);
      check('quoted deadline survives delivery ' + index, order.data.shippingEstimatedDays === (index === 0 ? 0 : index === 1 ? 1 : 7));
      if (index === 2) check('Correios tracking persists', order.data.shippingTrackingCode === 'QA123456789BR');
    }
    const notifications = await request('/api/customers/me/notifications', { token: customerToken });
    check('one notification per actual phase change', notifications.status === 200 && notifications.data.length === 9);
    check('notification payload identifies its order', notifications.data.every((n) => orderIds.includes(n.data?.orderId)));
    const otherNotifications = await request('/api/customers/me/notifications', { token: otherToken });
    check('notifications are isolated by account', otherNotifications.status === 200 && otherNotifications.data.length === 0);
    report.passed = true;
  } catch (error) {
    report.passed = false; report.failure = error.code || error.message; process.exitCode = 1;
  } finally {
    try {
      await prisma.$transaction(async (tx) => {
        await clearAdminFixtureEvents(tx);
        await tx.notification.deleteMany({ where: { customerId: { in: customerIds } } });
        await tx.customerPushDevice.deleteMany({ where: { customerId: { in: customerIds } } });
        await tx.payment.deleteMany({ where: { orderId: { in: orderIds } } });
        await tx.order.deleteMany({ where: { id: { in: orderIds }, customerId: customerIds[0] } });
        await tx.customer.deleteMany({ where: { id: { in: customerIds } } });
        await tx.admin.deleteMany({ where: { id: adminId } });
      }, { timeout: 20_000 });
      for (const id of authUsers) {
        const result = await supabase.auth.admin.deleteUser(id);
        if (result.error) throw Error('QA_AUTH_CLEANUP_FAILED');
      }
      report.cleaned = true;
    } catch (error) { report.cleanupFailure = error.code || error.message; process.exitCode = 1; }
    report.finishedAt = new Date().toISOString();
    fs.writeFileSync('data/order-push-production-proof.json', JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify(report));
    await prisma.$disconnect();
  }
})().catch((error) => { console.error(error.name); process.exitCode = 1; prisma.$disconnect(); });
