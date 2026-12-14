const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { DiditMcpClient } = require('./didit-mcp-client.cjs');
const { ORG, LIVE, SANDBOX, unpack } = require('./audit-didit-account.cjs');
const output = path.resolve(__dirname, '../../artifacts/home-adult-shortcut');
async function main() {
  const baseline = JSON.parse(fs.readFileSync(path.join(output, 'didit-workflow-audit.json'))).basicLive;
  const schemas = JSON.parse(fs.readFileSync(path.join(output, 'didit-feature-schemas.json')));
  const features = ['OCR', 'LIVENESS', 'FACE_MATCH', 'IP_ANALYSIS'];
  const nodes = {};
  for (let i = 0; i < features.length; i++) {
    const feature = features[i], config = {};
    for (const key of Object.keys(schemas[feature].features[feature].fields)) if (baseline[key] != null) config[key] = baseline[key];
    if (feature === 'OCR') Object.assign(config, { documents_allowed: { BRA: baseline.documents_allowed.BRA }, is_age_restrictions_enabled: true,
      minimum_age: 18, minimum_age_action: 'DECLINE', age_restrictions_by_country: { BRA: { minimum_age: 18, maximum_age: null, states: null } } });
    nodes[feature.toLowerCase()] = { node_type: 'feature', feature, config, next: features[i + 1]?.toLowerCase() || 'final' };
  }
  nodes.final = { node_type: 'status', session_status: 'Determine' };
  const graph = { start_node: 'ocr', nodes }, client = new DiditMcpClient(), report = { at: new Date().toISOString(), priceCapUSD: 0.33, applications: [] };
  try {
    await client.start();
    for (const [application, workflow] of [[SANDBOX, 'ab90a065-e607-4d8e-ac47-4ed331272b0e'], [LIVE, 'a52f5d13-7505-4263-acf8-159b3a98810f']]) {
      const args = { organization_id: ORG, application_id: application, workflow_id: workflow };
      const validation = unpack(await client.call('didit_workflow_validate_graph', { ...args, graph, include_config: false }));
      fs.writeFileSync(path.join(output, `didit-graph-validation-${application === LIVE ? 'live' : 'sandbox'}.json`), JSON.stringify(validation, null, 2));
      if (validation.valid === false || validation.is_valid === false || validation.errors?.length) throw Error('Provider graph validation failed');
      const saved = unpack(await client.call('didit_workflow_set_graph', { ...args, graph, publish: false }));
      fs.writeFileSync(path.join(output, `didit-graph-draft-${application === LIVE ? 'live' : 'sandbox'}.json`), JSON.stringify(saved, null, 2));
      if (saved.applied === false) throw Error('Provider refused graph');
      const version = saved.version_uuid ?? saved.workflow?.version_uuid ?? saved.data?.version_uuid ?? workflow;
      const fresh = unpack(await client.call('didit_workflow_get', { ...args, workflow_id: version }));
      const amount = Number(fresh.cached_max_price ?? fresh.cached_price_summary?.max_price);
      assert(Number.isFinite(amount) && amount <= 0.33, 'Price exceeds the explicitly authorized maximum');
      const published = unpack(await client.call('didit_workflow_publish', { ...args, workflow_id: version }));
      report.applications.push({ application, workflow, version, priceUSD: amount, published });
      fs.writeFileSync(path.join(output, 'didit-configured-workflows.json'), JSON.stringify(report, null, 2));
      console.log(JSON.stringify({ application, workflow, version, priceUSD: amount, publicationResponseKeys: Object.keys(published) }));
    }
  } finally { client.close(); }
}
main().catch(error => { console.error(error.message); process.exitCode = 2; });
