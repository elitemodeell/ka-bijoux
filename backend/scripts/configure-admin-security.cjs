// Installs only a NEW dedicated encryption key. Never overwrites existing keys.
const fs = require('node:fs'); const path = require('node:path'); const { parseEnv } = require('node:util'); const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const { ADMIN_MFA_ENCRYPTION_KEY: key } = parseEnv(fs.readFileSync(path.join(root, '.env.admin-security.local'), 'utf8'));
if (Buffer.from(key || '', 'base64').length !== 32) throw Error('Invalid key');
const cli = path.join(process.env.APPDATA, 'npm', 'node_modules', 'vercel', 'dist', 'index.js');
const r = spawnSync(process.execPath, [cli, 'env', 'add', 'ADMIN_MFA_ENCRYPTION_KEY', 'production', '--sensitive', '--yes'], { cwd: root, input: key, encoding: 'utf8', timeout: 90000 });
if (r.status !== 0) throw Error('Key was not installed. Existing values must never be overwritten; inspect Vercel environment metadata.');
console.log('Dedicated production MFA encryption key installed (value hidden).');
