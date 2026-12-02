const { execFileSync } = require('node:child_process');
const config = require('../app.json').expo;

const EXPECTED = {
  EXUpdatesEnabled: ['bool', 'true'],
  EXUpdatesURL: ['string', 'https://u.expo.dev/0d5ab81a-3a19-47f3-96e6-90d8e2767e93'],
  EXUpdatesRuntimeVersion: ['string', '1.0.0'],
  EXUpdatesCheckOnLaunch: ['string', 'ALWAYS'],
  'EXUpdatesRequestHeaders:expo-channel-name': ['string', 'production'],
};

function configureProductionUpdates(file, { verifyOnly = false, run } = {}) {
  if (config.updates?.enabled !== true || config.runtimeVersion !== '1.0.0' ||
      config.updates.url !== EXPECTED.EXUpdatesURL[1] ||
      config.updates.requestHeaders?.['expo-channel-name'] !== 'production') {
    throw new Error('App configuration does not target the confirmed production runtime/channel');
  }
  const invoke = run ?? ((command) => execFileSync('/usr/libexec/PlistBuddy', ['-c', command, file], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim());
  if (!verifyOnly) {
    try { invoke('Print :EXUpdatesRequestHeaders'); }
    catch { invoke('Add :EXUpdatesRequestHeaders dict'); }
    for (const [key, [type, value]] of Object.entries(EXPECTED)) {
      try { invoke(`Set :${key} ${value}`); }
      catch { invoke(`Add :${key} ${type} ${value}`); }
    }
  }
  const verified = {};
  for (const [key, [, value]] of Object.entries(EXPECTED)) {
    const actual = String(invoke(`Print :${key}`)).trim();
    if (actual !== value) throw new Error(`Native production update mismatch: ${key}=${actual}`);
    verified[key] = actual;
  }
  return verified;
}

module.exports = { configureProductionUpdates, EXPECTED };
if (require.main === module) {
  const file = process.argv[2];
  if (!file) throw new Error('Provide the generated or signed app Expo.plist path');
  console.log(JSON.stringify({ file, verified: configureProductionUpdates(file, { verifyOnly: process.argv.includes('--verify') }) }, null, 2));
}
