// EAS metadata GET/query only: never reads keyP8, creates, assigns or revokes keys.
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
async function inspect() {
  const auth = JSON.parse(fs.readFileSync(path.join(os.homedir(), ".expo/state.json"), "utf8")).auth;
  const query = `query { account { byName(accountName:"ka-bijoux") { applePushKeysPaginated(first:100) { edges { node { id keyIdentifier appleTeam { appleTeamIdentifier } iosAppCredentialsList { appleAppIdentifier { bundleIdentifier } } } } pageInfo { hasNextPage } } } } app { byFullName(fullName:"@ka-bijoux/ka-bijoux") { iosAppCredentials { appleAppIdentifier { bundleIdentifier } pushKey { id keyIdentifier } } } } }`;
  const response = await fetch("https://api.expo.dev/graphql", { method: "POST", headers: { "Content-Type": "application/json", "expo-session": auth.sessionSecret }, body: JSON.stringify({ query }), signal: AbortSignal.timeout(20000) });
  const body = await response.json(); if (!response.ok || body.errors) throw new Error("Read-only EAS push metadata unavailable; no credential changed.");
  const keys = body.data.account.byName.applePushKeysPaginated, app = body.data.app.byFullName.iosAppCredentials.find(item => item.appleAppIdentifier.bundleIdentifier === "com.kabijoux.app");
  return { checkedAt: new Date().toISOString(), readOnly: true, bundleIdentifier: "com.kabijoux.app", appPushKeyAssigned: !!app?.pushKey, existingTeamKeys: keys.edges.map(({ node }) => ({ keyIdentifier: node.keyIdentifier, appleTeamIdentifier: node.appleTeam.appleTeamIdentifier, assignedToThisBundle: node.iosAppCredentialsList.some(item => item.appleAppIdentifier.bundleIdentifier === "com.kabijoux.app") })), additionalPages: keys.pageInfo.hasNextPage, privateKeyRead: false, remoteChanges: false, physicalDeviceDeliveryTested: false };
}
if (require.main === module) inspect().then(report => { fs.writeFileSync(path.resolve(__dirname, "../../backend/data/current-testflight-push-credentials.json"), JSON.stringify(report, null, 2) + "\n"); console.log(JSON.stringify(report)); }).catch(error => { console.error(error.message); process.exitCode = 2; });
module.exports = { inspect };
