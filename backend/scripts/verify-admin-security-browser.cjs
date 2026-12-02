// Optional, uses an ALREADY installed Playwright/Chromium. Never installs dependencies.
const fs = require('node:fs'), path = require('node:path');
const { parseEnv } = require('node:util'), { randomUUID, randomBytes } = require('node:crypto');
const bcrypt = require('bcryptjs'), { PrismaClient } = require('@prisma/client');
if (!process.env.KA_QA_PLAYWRIGHT_PATH || !process.env.KA_QA_CHROMIUM_PATH) throw Error('Provide existing KA_QA_PLAYWRIGHT_PATH and KA_QA_CHROMIUM_PATH.');
const { chromium } = require(process.env.KA_QA_PLAYWRIGHT_PATH);
Object.assign(process.env, parseEnv(fs.readFileSync('.env', 'utf8')));
const p = new PrismaClient(), id = `security-ui-${randomUUID()}`, email = `${id}@example.invalid`, password = randomBytes(24).toString('base64url');
let browser;
(async () => {
  await p.admin.create({ data: { id, name: 'TESTE interface seguranca', email, password: await bcrypt.hash(password, 12), role: 'EMPLOYEE', permissions: [], emailVerifiedAt: new Date() } });
  const login = await fetch('https://kabijoux.com.br/api/auth/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
  const body = await login.json(); if (!body.data?.token) throw Error(`UI fixture login failed: ${login.status}`);
  browser = await chromium.launch({ headless: true, executablePath: process.env.KA_QA_CHROMIUM_PATH });
  const context = await browser.newContext();
  await context.addCookies([{ name: 'ka-admin-token', value: body.data.token, domain: 'kabijoux.com.br', path: '/', httpOnly: true, secure: true, sameSite: 'Lax' }]);
  const page = await context.newPage(), errors = [], checks = [];
  page.on('pageerror', e => errors.push(e.message));
  for (const [label, width, height] of [['desktop', 1366, 900], ['mobile', 390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.goto('https://kabijoux.com.br/admin/minha-conta', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.getByRole('button', { name: 'Configurar aplicativo autenticador' }).waitFor();
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw Error('Account horizontal overflow');
    await page.screenshot({ path: path.join('data', `admin-security-account-${label}-proof.png`), fullPage: true });
    checks.push(`real own-account ${label} rendered without horizontal overflow`);
    await page.goto(`https://kabijoux.com.br/admin/login/confirmar#token=${'x'.repeat(43)}&kind=INVITE`, { waitUntil: 'domcontentloaded' });
    await page.getByText('Criar senha (12 a 72 caracteres)', { exact: false }).waitFor();
    if (await page.evaluate(() => location.hash !== '')) throw Error('Fragment not cleared');
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw Error('Confirmation horizontal overflow');
    await page.screenshot({ path: path.join('data', `admin-security-confirm-${label}-proof.png`), fullPage: true });
    checks.push(`real invitation ${label} rendered and token fragment removed`);
  }
  if (errors.length) throw Error(`Browser errors: ${errors.join(',')}`);
  console.log(JSON.stringify({ checks, pageErrors: 0, viewports: [1366, 390] }));
})().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(async () => {
  if (browser) await browser.close();
  await p.admin.deleteMany({ where: { id, name: 'TESTE interface seguranca' } });
  await p.$disconnect();
});
