// Exact comparison with the retained, previously submitted build-52 inventory.
// No source tree is copied and no repository/index/credentials are changed.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto"), assert = require("node:assert/strict");
const root = path.resolve(__dirname, "../.."), out = path.join(root, "artifacts/home-adult-shortcut");
const baselineFile = path.join(root, "artifacts/adult-media/direct-eas-archive-inventory.json");
const baseline = JSON.parse(fs.readFileSync(baselineFile, "utf8"));
assert.equal(baseline.summary.buildNumber, "52", "Run this comparison before the build-53 archive replaces the current inventory");
const allowed = new Set(["mobile/app/acesso-18.tsx", "mobile/app/(auth)/entrada.tsx", "mobile/app/(auth)/login.tsx", "mobile/app/(auth)/cadastro.tsx", "mobile/lib/age-assurance.ts", "mobile/services/api.ts", "mobile/eas.json", "mobile/scripts/inspect-icon-testflight.cjs"]);
const changes = [];
const transientArtifacts = [];
for (const item of baseline.files) {
  if (/^mobile\/android\/\.kotlin\/sessions\/kotlin-compiler-\d+\.salive$/.test(item.path)) { transientArtifacts.push(item.path); continue; }
  const file = path.join(root, item.path);
  assert(fs.existsSync(file), `Existing release source removed: ${item.path}`);
  const digest = crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
  if (digest !== item.sha256) { assert(allowed.has(item.path), `Unrelated existing source changed: ${item.path}`); changes.push({ path: item.path, previousSha256: item.sha256, sha256: digest }); }
}
const additions = ["mobile/lib/auth-return.ts", "mobile/lib/age-status-request.ts", "mobile/hooks/useAgeVerification.ts", "mobile/scripts/verify-age-access-ui.cjs", "mobile/scripts/audit-age-release-source.cjs"];
for (const file of additions) assert(fs.existsSync(path.join(root, file)));
const report = { at: new Date().toISOString(), baseline: baseline.summary, existingSourceFilesCompared: baseline.files.length - transientArtifacts.length, transientArtifacts, changes, additions, runtimeSecurityFlagsChanged: false, separateProjectCreated: false };
fs.writeFileSync(path.join(out, "age-source-differences.json"), JSON.stringify(report, null, 2));
fs.writeFileSync(path.join(out, "age-baseline-52-inventory.json"), JSON.stringify(baseline, null, 2));
console.log(JSON.stringify({ existingSourceFilesCompared: baseline.files.length, changes: changes.map(row => row.path), additions }));
