/* Production UI verification. Creates only an isolated administrative QA identity,
 * never commercial data, and removes that exact identity in finally. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { chromium, devices } = require('C:/projeto/elitemodell/node_modules/playwright-core');

for (const line of fs.readFileSync(path.join(__dirname, '../.env'), 'utf8').split(/\r?\n/)) {
  const match = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
  if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
}
const baseline = process.argv.includes('--baseline');
const base = 'https://kabijoux.com.br';
const prisma = new PrismaClient();
const permissions = ['dashboard.view', 'orders.view', 'customers.view', 'products.view', 'inventory.view', 'notifications.view'];
const principalHash = value => crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
const output = path.join(__dirname, '../data');

(async () => {
  let fixture, browser, principal;
  const results = { phase: baseline ? 'baseline' : 'release', at: new Date().toISOString(), environment: 'Production; Chromium device emulation, not physical Safari/Android', network: '4G: 9 Mbps down, 1.5 Mbps up, 150 ms latency, CPU 4x', permissions, devices: [], assertions: [], privacy: 'Real commercial data; personal customer/contact/address cells masked in screenshots. No orders or customers created.' };
  try {
    principal = principalHash(await prisma.admin.findUnique({ where: { email: 'admin@kabijoux.com.br' } }));
    const recipients = principalHash(await prisma.adminEmailRecipient.findMany({ orderBy: { id: 'asc' } }));
    const password = crypto.randomBytes(24).toString('base64url');
    fixture = await prisma.admin.create({ data: { name: 'Equipe QA visual', email: `qa-admin-ux-${crypto.randomUUID()}@example.invalid`, password: await bcrypt.hash(password, 12), role: 'EMPLOYEE', permissions, active: true, emailVerifiedAt: new Date(), emailVerificationRequired: true } });
    browser = await chromium.launch({ executablePath: path.join(process.env.LOCALAPPDATA, 'ms-playwright/chromium-1223/chrome-win64/chrome.exe'), headless: true });
    const lastOrder = await prisma.order.findFirst({ orderBy: { createdAt: 'desc' }, select: { id: true } });
    for (const [name, options] of [['desktop', { viewport: { width: 1440, height: 1000 } }], ['iphone', devices['iPhone 13']], ['android', devices['Pixel 7']]]) {
      const context = await browser.newContext({ ...options, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
      const login = await context.request.post(`${base}/api/auth/admin/login`, { headers: { Origin: base }, data: { email: fixture.email, password } });
      assert.equal(login.status(), 200, `QA login ${name}`);
      const page = await context.newPage();
      page.setDefaultNavigationTimeout(90_000);
      page.setDefaultTimeout(30_000);
      const client = await context.newCDPSession(page);
      await client.send('Network.enable');
      await client.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 9e6 / 8, uploadThroughput: 1.5e6 / 8, connectionType: 'cellular4g' });
      await client.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await page.addInitScript(() => {
        window.__ux = { lcp: 0, cls: 0 };
        new PerformanceObserver(list => { for (const entry of list.getEntries()) window.__ux.lcp = entry.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
        new PerformanceObserver(list => { for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__ux.cls += entry.value; }).observe({ type: 'layout-shift', buffered: true });
      });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(`${base}/admin/dashboard`, { waitUntil: 'domcontentloaded' });
      await page.locator('h1').waitFor();
      await page.locator('nav[aria-label="Menu administrativo"] a').first().waitFor({ state: 'attached' });
      if (!baseline) await page.getByRole('heading', { name: 'Seu dia na KA Bijoux' }).waitFor();
      await page.waitForTimeout(1400);
      const metrics = await page.evaluate(() => {
        const nav = performance.getEntriesByType('navigation')[0];
        const resources = performance.getEntriesByType('resource');
        return { ...window.__ux, ttfb: nav.responseStart, domContentLoaded: nav.domContentLoadedEventEnd, javascriptBytes: resources.filter(r => r.name.includes('.js')).reduce((sum,r) => sum + r.transferSize, 0), resources: resources.length, horizontalOverflow: document.documentElement.scrollWidth > innerWidth };
      });
      assert.equal(metrics.horizontalOverflow, false, `${name} dashboard overflow`);
      assert.equal(await page.locator('a[href="/admin/equipe"]').count(), 0);
      assert.equal(await page.locator('a[href="/admin/configuracoes"]').count(), 0);
      assert.equal(await page.locator('a[href="/admin/relatorios"]').count(), 0);
      const screenshots = [];
      async function capture(label) {
        const filename = `admin-ux-${baseline ? 'before' : 'after'}-${name}-${label}.png`;
        const mask = page.locator('td[data-label="Cliente"],td[data-label="Contato"],.card').filter({ has: page.locator('h3').filter({ hasText: /^(Cliente|Entrega)$/ }) });
        await page.screenshot({ path: path.join(output, filename), fullPage: true, maskColor: '#e6e8ed', mask: [page.locator('td[data-label="Cliente"],td[data-label="Contato"]'), mask] });
        screenshots.push(filename);
        if (!baseline && label === 'dashboard' && name !== 'desktop') {
          const viewportFile = filename.replace('.png', '-viewport.png');
          await page.screenshot({ path: path.join(output, viewportFile), fullPage: false });
          screenshots.push(viewportFile);
        }
      }
      await capture('dashboard');
      if (!baseline) {
        const bottom = page.locator('nav[aria-label="Navega\u00e7\u00e3o principal"]');
        if (name !== 'desktop') {
          assert.equal(await bottom.isVisible(), true);
          assert.equal(await bottom.getByRole('link').count(), 5);
          const started = Date.now();
          await bottom.getByRole('link', { name: 'Pedidos', exact: true }).click();
          await page.getByRole('heading', { name: 'Pedidos', exact: true }).waitFor();
          metrics.ordersNavigationMs = Date.now() - started;
        }
        for (const [label, route] of [['pedidos', '/admin/pedidos'], ['clientes', '/admin/clientes'], ['produtos', '/admin/produtos'], ['estoque', '/admin/estoque?stock=low'], ['notificacoes', '/admin/notificacoes'], ['conta', '/admin/minha-conta'], ...(lastOrder ? [['pedido-detalhe', `/admin/pedidos/${lastOrder.id}`]] : [])]) {
          await page.goto(`${base}${route}`, { waitUntil: 'domcontentloaded' });
          await page.locator('h1').waitFor();
          if (label === 'pedido-detalhe') await page.getByRole('heading', { name: 'Itens do Pedido', exact: true }).waitFor();
          if (label === 'notificacoes') await page.locator('#admin-content section.card').getByText('Minhas prefer\u00eancias', { exact: true }).waitFor();
          await page.waitForTimeout(400);
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${name} ${label} overflow`);
          if (label === 'pedidos') assert.equal(await page.locator('td[data-label="Total"]').filter({ hasText: /R\$/ }).count(), 0);
          await capture(label);
        }
        const forbidden = await context.request.get(`${base}/api/admin/team`);
        assert.equal(forbidden.status(), 403);
        if (lastOrder) {
          const detail = await context.request.get(`${base}/api/admin/orders/${lastOrder.id}`);
          const body = await detail.json();
          assert.equal(body.data.canViewValues, false); assert.equal(body.data.canUpdateStatus, false);
          assert.ok(body.data.total == null);
        }
      }
      assert.deepEqual(errors, [], `${name} uncaught browser errors`);
      results.devices.push({ name, viewport: options.viewport, metrics, screenshots, browserErrors: errors });
      fs.writeFileSync(path.join(output, `admin-ux-${results.phase}-evidence.json`), JSON.stringify(results, null, 2));
      console.log(JSON.stringify({ device: name, metrics, screenshots: screenshots.length }));
      await context.close();
    }
    if (!baseline) {
      await prisma.admin.update({ where: { id: fixture.id }, data: { permissions: ['dashboard.view'], sessionVersion: { increment: 1 } } });
      const restricted = await browser.newContext({ ...devices['Pixel 7'] });
      assert.equal((await restricted.request.post(`${base}/api/auth/admin/login`, { headers: { Origin: base }, data: { email: fixture.email, password } })).status(), 200);
      const page = await restricted.newPage();
      const requests = [];
      page.on('request', request => requests.push(request.url()));
      await page.goto(`${base}/admin/dashboard`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
      await page.locator('nav[aria-label="Navega\u00e7\u00e3o principal"] a').first().waitFor();
      await page.waitForTimeout(1000);
      assert.equal(await page.locator('nav[aria-label="Navega\u00e7\u00e3o principal"] a').count(), 2);
      assert.equal(await page.locator('.admin-metric').count(), 0);
      assert.equal(requests.filter(url => /\/api\/admin\/(orders|products|notifications)/.test(url)).length, 0, 'No unauthorized module API fetches');
      const restrictedOrder = await restricted.request.get(`${base}/api/admin/orders/${lastOrder?.id ?? 'qa-no-order'}`);
      assert.ok([401, 403, 500].includes(restrictedOrder.status()));
      assert.equal((await restrictedOrder.json()).data, undefined);
      results.dashboardOnlyOrderDenialStatus = restrictedOrder.status();
      await restricted.close();
      await prisma.admin.update({ where: { id: fixture.id }, data: { permissions, mustChangePassword: true, sessionVersion: { increment: 1 } } });
      const temporary = await browser.newContext({ ...devices['iPhone 13'] });
      assert.equal((await temporary.request.post(`${base}/api/auth/admin/login`, { headers: { Origin: base }, data: { email: fixture.email, password } })).status(), 200);
      const account = await temporary.newPage();
      await account.goto(`${base}/admin/dashboard`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
      await account.locator('#current-password').waitFor();
      await account.waitForTimeout(1500);
      assert.equal(new URL(account.url()).pathname, '/admin/minha-conta');
      assert.equal(await account.locator('nav[aria-label="Menu administrativo"] a').count(), 0);
      assert.equal(await account.locator('nav[aria-label="Navega\u00e7\u00e3o principal"] a').count(), 1);
      const temporaryOrder = await temporary.request.get(`${base}/api/admin/orders/${lastOrder?.id ?? 'qa-no-order'}`);
      assert.ok([401, 403, 500].includes(temporaryOrder.status()));
      assert.equal((await temporaryOrder.json()).data, undefined);
      results.temporaryPasswordOrderDenialStatus = temporaryOrder.status();
      await temporary.close();
      results.assertions.push('Dashboard-only account: only two mobile tabs; no unauthorized module API fetches; order details API denies data', 'Temporary password: dashboard redirects to account without a reload loop; only account navigation; order details API denies data');
      if (restrictedOrder.status() === 500 || temporaryOrder.status() === 500) results.preexistingObservation = 'Legacy order-details handler maps authorization errors to generic HTTP 500 rather than 401/403. No order data is returned. This redesign does not change that handler.';
    }
    assert.equal(principalHash(await prisma.admin.findUnique({ where: { email: 'admin@kabijoux.com.br' } })), principal, 'Principal unchanged');
    assert.equal(principalHash(await prisma.adminEmailRecipient.findMany({ orderBy: { id: 'asc' } })), recipients, 'External recipients unchanged');
    results.assertions.push('All three viewports: no horizontal overflow or uncaught browser errors; unauthorized navigation absent', 'Principal and external commercial recipients unchanged', 'No customer/order/commercial writes');
    if (!baseline) results.assertions.push('All operational pages captured in all three viewports', 'Five permission-filtered mobile tabs', 'Read-only employee: team API 403, no order financial values or update authority');
    fs.writeFileSync(path.join(output, `admin-ux-${results.phase}-evidence.json`), JSON.stringify(results, null, 2));
  } finally {
    await browser?.close();
    if (fixture) {
      await prisma.$transaction([
        prisma.adminRealtimeTicket.deleteMany({ where: { adminId: fixture.id } }),
        prisma.adminNotificationPreference.deleteMany({ where: { adminId: fixture.id } }),
        prisma.adminPushSubscription.deleteMany({ where: { adminId: fixture.id } }),
        prisma.adminNotification.deleteMany({ where: { adminId: fixture.id } }),
        prisma.admin.delete({ where: { id: fixture.id } }),
      ]);
      console.log('Exact QA identity and its temporary session resources removed; audit preserved.');
    }
    await prisma.$disconnect();
  }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
