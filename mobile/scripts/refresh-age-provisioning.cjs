// Creates a fresh App Store provisioning profile for the existing KA Bijoux
// App ID and certificate, then attaches it to the existing EAS build credential.
// The previous profile and certificate are preserved.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const assert = require('node:assert/strict');
const { loadEasAppleCredential } = require('./eas-apple-credential.cjs');

const BUNDLE = 'com.kabijoux.app';
const PROFILE_NAME = 'KA Bijoux App Store Age App Attest 2026-12-18 verified';
function profileXml(encoded) {
  const openssl = ['C:/Program Files/Git/usr/bin/openssl.exe', 'C:/Program Files/Git/mingw64/bin/openssl.exe'].find(fs.existsSync) ?? 'openssl';
  const result = spawnSync(openssl, ['cms', '-verify', '-inform', 'DER', '-noverify'], { input: Buffer.from(encoded, 'base64'), encoding: 'utf8', maxBuffer: 2 * 1024 * 1024, windowsHide: true });
  if (result.status !== 0) throw Error('Provisioning profile CMS could not be decoded');
  return result.stdout;
}
function ageEntitlement(encoded) {
  const xml = profileXml(encoded);
  return /<key>com\.apple\.developer\.declared-age-range<\/key>\s*<true\s*\/>/.test(xml);
}
function appAttestEntitlement(encoded) {
  const xml = profileXml(encoded);
  return /<key>com\.apple\.developer\.devicecheck\.appattest-environment<\/key>\s*<string>production<\/string>/.test(xml);
}
async function appleClient() {
  const key = await loadEasAppleCredential();
  const enc = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const head = enc({ alg: 'ES256', kid: key.keyId, typ: 'JWT' }) + '.' + enc({ iss: key.issuer, iat: now, exp: now + 900, aud: 'appstoreconnect-v1' });
  const token = head + '.' + crypto.sign('sha256', Buffer.from(head), { key: key.privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  key.privateKey.fill(0);
  const request = async (method, route, body) => {
    const url = new URL(route, 'https://api.appstoreconnect.apple.com/v1/');
    assert.equal(url.origin, 'https://api.appstoreconnect.apple.com');
    const response = await fetch(url, { method, headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(30000), redirect: 'error' });
    const json = await response.json();
    if (!response.ok) throw Error('Apple API ' + method + ' ' + route.split('?')[0] + ' HTTP ' + response.status + ': ' + String(json.errors?.[0]?.detail ?? json.errors?.[0]?.title ?? '').slice(0, 150));
    return json;
  };
  return { request, signingIdentity: key.signingIdentity };
}
async function easClient() {
  const cli = [process.env.EAS_CLI_JS_PATH, process.env.APPDATA && path.join(process.env.APPDATA, 'npm/node_modules/eas-cli/bin/run')].find(file => file && fs.existsSync(file));
  assert(cli, 'EAS CLI unavailable');
  const root = path.resolve(path.dirname(cli), '../build');
  const { getStateJsonPath } = require(path.join(root, 'utils/paths'));
  const auth = fs.existsSync(getStateJsonPath()) ? JSON.parse(fs.readFileSync(getStateJsonPath(), 'utf8')).auth : {};
  assert(process.env.EXPO_TOKEN || auth?.sessionSecret, 'EAS authentication unavailable');
  const client = require(path.join(root, 'commandUtils/context/contextUtils/createGraphqlClient')).createGraphqlClient({ accessToken: process.env.EXPO_TOKEN, sessionSecret: auth?.sessionSecret });
  const response = await client.query('query { app { byFullName(fullName: "@ka-bijoux/ka-bijoux") { iosAppCredentials { appleAppIdentifier { bundleIdentifier } iosAppBuildCredentialsList { iosDistributionType provisioningProfile { id developerPortalIdentifier } } } } } }', {}, { requestPolicy: 'network-only', noRetry: true }).toPromise();
  assert(!response.error, 'EAS credential query failed');
  const app = response.data?.app?.byFullName?.iosAppCredentials?.find(item => item.appleAppIdentifier?.bundleIdentifier === BUNDLE);
  const profile = app?.iosAppBuildCredentialsList?.find(item => item.iosDistributionType === 'APP_STORE')?.provisioningProfile;
  assert(profile?.id && profile?.developerPortalIdentifier, 'Official EAS App Store profile missing');
  return { client, root, profile };
}
async function main() {
  const apply = process.argv.includes('--apply');
  const [{ request, signingIdentity }, eas] = await Promise.all([appleClient(), easClient()]);
  assert(signingIdentity?.certificateId && signingIdentity?.profileId, 'Existing official signing identity unavailable');
  assert.equal(eas.profile.developerPortalIdentifier, signingIdentity.profileId);
  const ids = await request('GET', 'bundleIds?filter[identifier]=' + encodeURIComponent(BUNDLE) + '&limit=20');
  assert.equal(ids.data.length, 1, 'Exact official bundle ID required');
  const bundleId = ids.data[0].id;
  const caps = await request('GET', 'bundleIds/' + bundleId + '/bundleIdCapabilities');
  assert(caps.data.some(item => item.attributes?.capabilityType === 'DECLARED_AGE_RANGE'), 'Declared Age Range capability not yet active');
  if (process.argv.includes('--enable-app-attest') && !caps.data.some(item => item.attributes?.capabilityType === 'APP_ATTEST')) {
    await request('POST', 'bundleIdCapabilities', { data: { type: 'bundleIdCapabilities', attributes: { capabilityType: 'APP_ATTEST' }, relationships: { bundleId: { data: { type: 'bundleIds', id: bundleId } } } } });
    const enabled = await request('GET', 'bundleIds/' + bundleId + '/bundleIdCapabilities');
    assert(enabled.data.some(item => item.attributes?.capabilityType === 'APP_ATTEST'), 'App Attest capability was not enabled');
    caps.data = enabled.data;
  }
  const certificate = await request('GET', 'certificates/' + signingIdentity.certificateId);
  assert(['DISTRIBUTION', 'IOS_DISTRIBUTION'].includes(certificate.data.attributes.certificateType));
  assert(Date.parse(certificate.data.attributes.expirationDate) > Date.now());
  const old = await request('GET', 'profiles/' + signingIdentity.profileId);
  assert.equal(old.data.attributes.profileType, 'IOS_APP_STORE');
  const plan = { bundle: BUNDLE, existingProfile: signingIdentity.profileId, existingCertificate: signingIdentity.certificateId, declaredAgeRangeCapability: true, appAttestCapability: caps.data.some(item => item.attributes?.capabilityType === 'APP_ATTEST'), oldProfileHasAgeEntitlement: ageEntitlement(old.data.attributes.profileContent), oldProfileHasAppAttestEntitlement: appAttestEntitlement(old.data.attributes.profileContent), apply };
  if (!apply) { console.log(JSON.stringify(plan)); return; }
  const current = await request('GET', 'profiles?filter[name]=' + encodeURIComponent(PROFILE_NAME) + '&limit=20');
  let fresh = current.data.find(item => item.attributes?.profileType === 'IOS_APP_STORE' && item.attributes?.profileState === 'ACTIVE' && ageEntitlement(item.attributes?.profileContent ?? ''));
  if (!fresh) {
    const body = { data: { type: 'profiles', attributes: { name: PROFILE_NAME, profileType: 'IOS_APP_STORE' }, relationships: { bundleId: { data: { type: 'bundleIds', id: bundleId } }, certificates: { data: [{ type: 'certificates', id: signingIdentity.certificateId }] } } } };
    const created = await request('POST', 'profiles', body);
    fresh = created.data;
  }
  assert(caps.data.some(item => item.attributes?.capabilityType === 'APP_ATTEST'), 'App Attest capability not active on official App ID');
  assert(fresh?.id && fresh.attributes?.profileContent && ageEntitlement(fresh.attributes.profileContent), 'Fresh profile did not include Declared Age Range');
  assert.equal(fresh.attributes.profileType, 'IOS_APP_STORE');
  const mutation = require(path.join(eas.root, 'credentials/ios/api/graphql/mutations/AppleProvisioningProfileMutation')).AppleProvisioningProfileMutation;
  await mutation.updateAppleProvisioningProfileAsync(eas.client, eas.profile.id, { appleProvisioningProfile: fresh.attributes.profileContent, developerPortalIdentifier: fresh.id });
  console.log(JSON.stringify({ ...plan, newProfile: fresh.id, profileState: fresh.attributes.profileState, easCredentialUpdated: true, oldProfilePreserved: true }));
}
main().catch(error => { console.error(error.message); process.exitCode = 2; });
