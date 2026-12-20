// Read-only check of the existing KA Bijoux EAS App Store profile.
// Prints entitlement presence only; never saves or prints the profile.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

async function main() {
  const cli = [process.env.EAS_CLI_JS_PATH, process.env.APPDATA && path.join(process.env.APPDATA, 'npm/node_modules/eas-cli/bin/run')].find(file => file && fs.existsSync(file));
  if (!cli) throw Error('EAS CLI not found');
  const root = path.resolve(path.dirname(cli), '../build');
  const { getStateJsonPath } = require(path.join(root, 'utils/paths'));
  const auth = fs.existsSync(getStateJsonPath()) ? JSON.parse(fs.readFileSync(getStateJsonPath(), 'utf8')).auth : {};
  if (!process.env.EXPO_TOKEN && !auth?.sessionSecret) throw Error('EAS session unavailable');
  const client = require(path.join(root, 'commandUtils/context/contextUtils/createGraphqlClient')).createGraphqlClient({ accessToken: process.env.EXPO_TOKEN, sessionSecret: auth?.sessionSecret });
  const response = await client.query('query { app { byFullName(fullName: "@ka-bijoux/ka-bijoux") { iosAppCredentials { appleAppIdentifier { bundleIdentifier } iosAppBuildCredentialsList { iosDistributionType provisioningProfile { status expiration provisioningProfile } } } } } }', {}, { requestPolicy: 'network-only', noRetry: true }).toPromise();
  if (response.error) throw Error('EAS profile query failed');
  const app = response.data?.app?.byFullName?.iosAppCredentials?.find(item => item.appleAppIdentifier?.bundleIdentifier === 'com.kabijoux.app');
  const profile = app?.iosAppBuildCredentialsList?.find(item => item.iosDistributionType === 'APP_STORE')?.provisioningProfile;
  if (!profile?.provisioningProfile) throw Error('Official App Store profile unavailable');
  const openssl = ['C:/Program Files/Git/usr/bin/openssl.exe', 'C:/Program Files/Git/mingw64/bin/openssl.exe'].find(fs.existsSync) ?? 'openssl';
  const cms = spawnSync(openssl, ['cms', '-verify', '-inform', 'DER', '-noverify'], { input: Buffer.from(profile.provisioningProfile, 'base64'), maxBuffer: 2 * 1024 * 1024, encoding: 'utf8', windowsHide: true });
  if (cms.status !== 0) throw Error(`Could not decode EAS profile (openssl status ${cms.status ?? 'missing'}: ${String(cms.stderr ?? cms.error?.message ?? '').slice(0, 240)})`);
  const content = cms.stdout;
  const entitlements = content.slice(content.indexOf('<key>Entitlements</key>'));
  const ageRange = /<key>com\.apple\.developer\.declared-age-range<\/key>\s*<true\s*\/>/.test(entitlements);
  const appAttest = /<key>com\.apple\.developer\.devicecheck\.appattest-environment<\/key>\s*<string>production<\/string>/.test(entitlements);
  console.log(JSON.stringify({ profileStatus: profile.status, expiration: profile.expiration, declaredAgeRange: ageRange, appAttestEntitlementInProfile: appAttest }));
  if (!ageRange) process.exitCode = 2;
}

main().catch(error => { console.error(error.message); process.exitCode = 2; });
