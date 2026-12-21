// Downloads the finished official EAS AAB without exposing its signed URL.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { cliPaths } = require('./direct-eas-archive.cjs');
const ID = '4ff419cd-97b4-4bc5-9b03-5bd3d4ca1ded';
const DESTINATION = path.resolve(__dirname, '../../artifacts/android/release/KA-Bijoux-1.1.6-vc21-google-play.aab');
async function main() {
  assert(!fs.existsSync(DESTINATION), 'Official AAB path already exists; inspect it before retrying');
  const cli = cliPaths();
  const view = spawnSync(process.execPath, [cli.entry, 'build:view', ID, '--json'], { cwd: path.resolve(__dirname, '..'), encoding: 'utf8', maxBuffer: 5 * 1024 * 1024, windowsHide: true, timeout: 90000 });
  assert.equal(view.status, 0, 'Could not read official EAS build');
  const build = JSON.parse(view.stdout);
  assert.equal(build.id, ID);
  assert.equal(build.status, 'FINISHED');
  assert.equal(build.platform, 'ANDROID');
  assert.equal(build.appVersion, '1.1.6');
  assert.equal(build.appBuildVersion, '21');
  assert.equal(build.project?.id, '0d5ab81a-3a19-47f3-96e6-90d8e2767e93');
  const url = build.artifacts?.buildUrl ?? build.artifacts?.applicationArchiveUrl;
  assert(url && new URL(url).protocol === 'https:', 'Official AAB URL unavailable');
  const download = spawnSync('curl.exe', ['--fail', '--location', '--silent', '--show-error', '--max-time', '300', '--output', DESTINATION, url], { cwd: path.resolve(__dirname, '..'), encoding: 'utf8', windowsHide: true, timeout: 310000 });
  assert.equal(download.status, 0, `Official AAB download failed: ${download.stderr || download.error?.message || 'curl error'}`);
  const size = fs.statSync(DESTINATION).size;
  assert(size > 10 * 1024 * 1024, 'Downloaded AAB is unexpectedly small');
  console.log(JSON.stringify({ buildId: ID, artifact: DESTINATION, bytes: size, status: build.status }));
}
main().catch(error => { console.error(error.message); process.exitCode = 2; });
