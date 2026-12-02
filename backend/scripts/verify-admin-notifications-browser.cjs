// Optional visual proof; reuse an installed playwright-core, never download browsers.
const { PrismaClient } = require('@prisma/client');
const fs = require('node:fs');
const { parseEnv } = require('node:util');
const { randomUUID, randomBytes } = require('node:crypto');
const bcrypt = require('bcryptjs');
const { chromium } = require(process.env.KA_QA_PLAYWRIGHT_PATH || 'playwright-core');
Object.assign(process.env, parseEnv(fs.readFileSync('.env', 'utf8')));
const prisma = new PrismaClient();
const id = `admin-browser-proof-${randomUUID()}`;
const eventId = `${id}-event`;
const origin = 'https://kabijoux.com.br';
let browser;
const report = {};

(async () => {
  const password = randomBytes(24).toString('base64url');
  await prisma.admin.create({ data: { id, name: 'TESTE visual controlado', email: `${id}@example.invalid`, password: await bcrypt.hash(password, 12), role: 'SUPER_ADMIN' } });
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const manifestResponse = await context.request.get(`${origin}/admin/manifest.webmanifest`);
  if (manifestResponse.status() !== 200 || (await manifestResponse.json()).scope !== '/admin/') throw Error('admin manifest unavailable');
  report.adminManifest = true;
  const login = await context.request.post(`${origin}/api/auth/admin/login`, { data: { email: `${id}@example.invalid`, password } });
  if (login.status() !== 200) throw Error('login failed');
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`${origin}/admin/dashboard`);
  const bell = page.getByRole('button', { name: /Notifica/ });
  await bell.waitFor({ timeout: 30000 });
  await bell.click();
  const dialog = page.locator('dialog[open]');
  await dialog.getByText('Conectado em tempo real', { exact: true }).waitFor({ timeout: 30000 });
  report.realtimeConnected = true;
  // Target only this disposable account, not the shared emit fan-out or customers.
  await prisma.adminNotificationEvent.create({ data: { id: eventId, key: eventId, type: 'ORDER_CREATED', payload: { label: 'TESTE tempo real controlado', quantity: 3, paymentStatus: 'AGUARDANDO' } } });
  await prisma.adminNotification.create({ data: { id: `${id}-notice`, adminId: id, eventId, type: 'ORDER_CREATED' } });
  await dialog.getByText('TESTE tempo real controlado', { exact: true }).waitFor({ timeout: 20000 });
  report.notificationAppearedWithoutReload = true;
  await page.screenshot({ path: 'data/admin-notifications-desktop-proof.png' });
  await dialog.getByRole('button', { name: /Marcar como lida/ }).click();
  await page.getByRole('button', { name: /Notifica.*0/ }).waitFor();
  report.readCountUpdated = true;
  await dialog.getByRole('button', { name: /Fechar notifica/ }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await bell.click();
  await page.screenshot({ path: 'data/admin-notifications-mobile-proof.png' });
  report.mobileNoHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  await dialog.getByRole('button', { name: /Fechar notifica/ }).click();
  await page.goto(`${origin}/admin/configuracoes/notificacoes`);
  await page.getByText(/Destinat/).first().waitFor();
  await page.screenshot({ path: 'data/admin-notifications-settings-mobile-proof.png' });
  report.desktopBell = true;
  report.mobileBell = true;
  report.browserErrors = errors;
  console.log(JSON.stringify(report));
  if (errors.length || !report.mobileNoHorizontalOverflow) throw Error('browser QA failed');
})().catch(error => {
  console.error(JSON.stringify({ report, error: error.message })); process.exitCode = 1;
}).finally(async () => {
  await browser?.close();
  await prisma.adminNotification.deleteMany({ where: { adminId: id } });
  await prisma.adminNotificationEvent.deleteMany({ where: { id: eventId, key: eventId } });
  await prisma.adminNotificationPreference.deleteMany({ where: { adminId: id } });
  await prisma.adminRealtimeTicket.deleteMany({ where: { adminId: id } });
  await prisma.admin.deleteMany({ where: { id, email: `${id}@example.invalid` } });
  await prisma.$disconnect();
});
