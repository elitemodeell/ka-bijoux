// Read-only verification of an exact authorized build in EAS/Apple.
// No credentials, artifact download URLs or tester identities are printed.
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const root = path.resolve(__dirname, "../..");
const output = path.join(root, "artifacts/home-adult-shortcut");
const buildId = process.env.KA_IOS_BUILD_ID || "2f28ea44-1502-4c90-bcae-be6285661426";
const appId = "6798015933", version = "1.1.4", build = process.env.KA_IOS_BUILD_NUMBER || "52";
assert(/^[a-f0-9-]{36}$/.test(buildId) && /^\d+$/.test(build), "Invalid build identity");

async function main() {
  const args = process.argv.slice(2);
  if (!args.includes("--apple-only")) {
    const cli = require("./direct-eas-archive.cjs").cliPaths();
    const { getStateJsonPath } = require(path.join(cli.build, "utils/paths"));
    const auth = JSON.parse(fs.readFileSync(getStateJsonPath(), "utf8")).auth;
    const { createGraphqlClient } = require(path.join(cli.build, "commandUtils/context/contextUtils/createGraphqlClient"));
    const client = createGraphqlClient({ accessToken: process.env.EXPO_TOKEN, sessionSecret: auth?.sessionSecret });
    const { BuildQuery } = require(path.join(cli.build, "graphql/queries/BuildQuery"));
    const row = await BuildQuery.byIdAsync(client, buildId, { useCache: false });
    assert.equal(row.id, buildId); assert.equal(row.project.id, "0d5ab81a-3a19-47f3-96e6-90d8e2767e93");
    assert.equal(row.platform, "IOS"); assert.equal(row.appVersion, version); assert.equal(row.appBuildVersion, build); assert.equal(row.buildProfile, "testflight-adult-security");
    const report = { at: new Date().toISOString(), identityVerified: true, id: row.id, status: row.status, version, build, platform: row.platform, profile: row.buildProfile, createdAt: row.createdAt, completedAt: row.completedAt, url: `https://expo.dev/accounts/ka-bijoux/projects/ka-bijoux/builds/${buildId}` };
    if (row.logFiles?.length) try {
      const url = new URL(row.logFiles.at(-1));
      if (url.protocol === "https:" && /(^|\.)(expo\.dev|expo\.io|eascdn\.net|googleapis\.com)$/.test(url.hostname)) {
        const response = await fetch(url, { headers: { Range: "bytes=-262144" }, redirect: "error", signal: AbortSignal.timeout(10000) });
        if (response.ok && (response.status === 206 || Number(response.headers.get("content-length") || Infinity) <= 262144)) {
          const phases = [];
          for (const line of (await response.text()).split("\n")) try { const item = JSON.parse(line); if (/^[A-Z_]{1,60}$/.test(item.phase || "") && phases.at(-1) !== item.phase) phases.push(item.phase); } catch {}
          report.recentPhases = phases.slice(-4);
        } else await response.body?.cancel();
      }
    } catch { /* Supplementary phase metadata never substitutes the build result. */ }
    fs.writeFileSync(path.join(output, `ios-eas-build-${build}.json`), JSON.stringify(report, null, 2));
    console.log(JSON.stringify({ eas: report }));
  }
  if (args.includes("--eas-only")) return;
  const request = await require("./authorized-apple-age-rating.cjs").client();
  const app = await request("GET", `apps/${appId}`);
  assert.equal(app.data.attributes.bundleId, "com.kabijoux.app");
  const history = await request("GET", `builds?filter[app]=${appId}&sort=-uploadedDate&limit=200&include=preReleaseVersion`);
  assert(!history.links?.next, "Apple build pagination must be checked");
  const trains = new Map((history.included || []).filter(row => row.type === "preReleaseVersions").map(row => [row.id, row.attributes.version]));
  const matches = history.data.filter(row => row.attributes.version === build && trains.get(row.relationships?.preReleaseVersion?.data?.id) === version);
  assert(matches.length <= 1, "Ambiguous Apple build identity");
  const groups = await request("GET", `betaGroups?filter[app]=${appId}&limit=200`);
  assert(!groups.links?.next, "Apple group pagination must be checked");
  const group = groups.data.find(row => row.id === "e108b5d9-7a72-477f-bb32-321408ceb241" && row.attributes.isInternalGroup);
  assert(group, "Existing internal group unavailable");
  let candidate = null, includesBuild = false;
  if (matches.length) {
    const row = matches[0], beta = await request("GET", `builds/${row.id}/buildBetaDetail`);
    candidate = { id: row.id, processingState: row.attributes.processingState, expired: row.attributes.expired, uploadedDate: row.attributes.uploadedDate, internalBuildState: beta.data.attributes.internalBuildState, externalBuildState: beta.data.attributes.externalBuildState };
    let next = `betaGroups/${group.id}/builds?limit=200`, pages = 0;
    while (next) { assert(++pages <= 5, "Group pagination limit"); const page = await request("GET", next); includesBuild ||= page.data.some(item => item.id === row.id); next = page.links?.next; }
  }
  const report = { at: new Date().toISOString(), readOnly: true, appId, bundle: app.data.attributes.bundleId, version, build, candidate, internalGroup: { id: group.id, name: group.attributes.name }, includesBuild, readyForInternalTesting: candidate?.processingState === "VALID" && !candidate.expired && candidate.internalBuildState === "IN_BETA_TESTING" && includesBuild, appReviewSubmitted: false, publicRelease: false };
  fs.writeFileSync(path.join(output, `ios-apple-testflight-${build}.json`), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ apple: report }));
}
main().catch(error => { console.error(error.message); process.exitCode = 2; });
