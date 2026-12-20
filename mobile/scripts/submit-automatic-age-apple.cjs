// Submits the validated KA Bijoux iOS 1.1.6 (63) build to App Store review.
// Run only after EAS upload and Apple processing mark the build VALID.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { loadEasAppleCredential } = require('./eas-apple-credential.cjs');

const APP = '6798015933';
const VERSION = '1.1.6';
const BUILD_NUMBER = '63';
const BUILD_ID = process.argv[2];
const RECEIPT = path.resolve(__dirname, '../../artifacts/home-adult-shortcut/apple-1.1.6-production-submission.json');

async function apiClient() {
  const key = await loadEasAppleCredential();
  const enc = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const head = enc({ alg: 'ES256', kid: key.keyId, typ: 'JWT' }) + '.' + enc({ iss: key.issuer, iat: now, exp: now + 900, aud: 'appstoreconnect-v1' });
  const token = head + '.' + crypto.sign('sha256', Buffer.from(head), { key: key.privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  key.privateKey.fill(0);
  return async (method, route, body) => {
    const url = new URL(route, 'https://api.appstoreconnect.apple.com/v1/');
    assert.equal(url.origin, 'https://api.appstoreconnect.apple.com');
    assert(url.pathname.startsWith('/v1/'));
    const response = await fetch(url, { method, headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), redirect: 'error', signal: AbortSignal.timeout(30000) });
    const raw = await response.text();
    const json = raw ? JSON.parse(raw) : {};
    if (!response.ok) throw Error('Apple API ' + method + ' ' + route.split('?')[0] + ' HTTP ' + response.status + ': ' + JSON.stringify(json.errors?.map(item => ({ code: item.code, detail: item.detail }))).slice(0, 500));
    return json;
  };
}
async function main() {
  assert(/^[a-f0-9-]{36}$/.test(BUILD_ID ?? ''), 'Pass the processed Apple build resource ID');
  const api = await apiClient();
  const app = await api('GET', 'apps/' + APP);
  assert.equal(app.data.attributes.bundleId, 'com.kabijoux.app');
  const build = await api('GET', 'builds/' + BUILD_ID + '?include=app,preReleaseVersion');
  assert.equal(build.data.attributes.version, BUILD_NUMBER);
  assert.equal(build.data.attributes.processingState, 'VALID');
  assert.equal(build.data.relationships.app.data.id, APP);
  assert(build.included.some(item => item.type === 'preReleaseVersions' && item.attributes.version === VERSION));
  const versions = await api('GET', 'apps/' + APP + '/appStoreVersions?limit=200');
  assert(!versions.links?.next, 'Version history pagination requires inspection');
  let version = versions.data.find(item => item.attributes.versionString === VERSION);
  if (!version) {
    version = (await api('POST', 'appStoreVersions', { data: { type: 'appStoreVersions', attributes: { platform: 'IOS', versionString: VERSION, releaseType: 'AFTER_APPROVAL' }, relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
  }
  assert(['PREPARE_FOR_SUBMISSION', 'READY_FOR_REVIEW', 'WAITING_FOR_REVIEW', 'IN_REVIEW'].includes(version.attributes.appStoreState), 'Version state does not allow submission: ' + version.attributes.appStoreState);
  if (['WAITING_FOR_REVIEW', 'IN_REVIEW'].includes(version.attributes.appStoreState)) {
    console.log(JSON.stringify({ alreadySubmitted: true, version: VERSION, build: BUILD_NUMBER, state: version.attributes.appStoreState }));
    return;
  }
  const versionId = version.id;
  const [localizations, review, currentBuild, infos] = await Promise.all([
    api('GET', 'appStoreVersions/' + versionId + '/appStoreVersionLocalizations'),
    api('GET', 'appStoreVersions/' + versionId + '/appStoreReviewDetail'),
    api('GET', 'appStoreVersions/' + versionId + '/relationships/build'),
    api('GET', 'apps/' + APP + '/appInfos?limit=200'),
  ]);
  const info = infos.data.find(item => item.attributes.appStoreState === 'PREPARE_FOR_SUBMISSION') ?? infos.data[0];
  assert(info, 'Apple app-info unavailable');
  const rating = await api('GET', 'appInfos/' + info.id + '/ageRatingDeclaration');
  assert.equal(rating.data.attributes.ageRatingOverrideV2, 'EIGHTEEN_PLUS');
  assert.equal(rating.data.attributes.ageAssurance, true);
  const pt = localizations.data.find(item => item.attributes.locale === 'pt-BR');
  assert(pt?.attributes.description, 'Brazilian listing description missing');
  const shots = await api('GET', 'appStoreVersionLocalizations/' + pt.id + '/appScreenshotSets');
  assert(shots.data.length > 0, 'App Store screenshots not inherited');
  assert(review.data?.attributes.demoAccountName && review.data?.attributes.demoAccountPassword && review.data?.attributes.contactEmail, 'Reviewer credentials or contact missing');
  const whatsNew = 'Acesso +18 simplificado quando a faixa etária confirmada da Apple estiver disponível, com validação de integridade do aplicativo. A verificação Didit continua como alternativa. Melhorias no catálogo, carrinho e finalização da compra.';
  const notes = 'KA Bijoux 1.1.6 (63), atualização oficial da loja de produtos físicos. A área Sex Shop +18 está visível na página inicial e permanece protegida por autenticação, imagens privadas e autorização no servidor. Caminho: Início > Sex Shop +18 > entrar > confirmar maioridade > vitrine. Em dispositivos compatíveis, uma faixa etária confirmada pela Apple e a integridade do app permitem comprovação automática; caso o sinal seja insuficiente ou indisponível, a Didit Live solicita documento e selfie. A conta de revisão usa as credenciais já cadastradas. Caso não possua comprovação de maioridade confirmada pelo sistema, será solicitado o fluxo Didit real. Não há aprovação biométrica simulada. Compras de produtos físicos por Pix ou cartão podem gerar cobrança real; não finalize um pagamento sem combinar com o contato de revisão.';
  if (pt.attributes.whatsNew !== whatsNew) await api('PATCH', 'appStoreVersionLocalizations/' + pt.id, { data: { type: 'appStoreVersionLocalizations', id: pt.id, attributes: { whatsNew } } });
  if (review.data.attributes.notes !== notes) await api('PATCH', 'appStoreReviewDetails/' + review.data.id, { data: { type: 'appStoreReviewDetails', id: review.data.id, attributes: { notes, demoAccountRequired: true } } });
  if (currentBuild.data?.id !== BUILD_ID) await api('PATCH', 'appStoreVersions/' + versionId + '/relationships/build', { data: { type: 'builds', id: BUILD_ID } });
  if (version.attributes.releaseType !== 'AFTER_APPROVAL') await api('PATCH', 'appStoreVersions/' + versionId, { data: { type: 'appStoreVersions', id: versionId, attributes: { releaseType: 'AFTER_APPROVAL' } } });
  const submissions = await api('GET', 'reviewSubmissions?filter[app]=' + APP + '&limit=200');
  assert(!submissions.links?.next, 'Review submission pagination requires inspection');
  let submission = submissions.data.find(item => item.attributes.platform === 'IOS' && !['COMPLETE', 'CANCELING', 'WAITING_FOR_REVIEW', 'IN_REVIEW'].includes(item.attributes.state));
  if (!submission) submission = (await api('POST', 'reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
  const items = await api('GET', 'reviewSubmissions/' + submission.id + '/items');
  if (!items.data.some(item => item.relationships?.appStoreVersion?.data?.id === versionId)) {
    assert(items.data.length === 0, 'Existing review draft has unrelated items');
    await api('POST', 'reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: { data: { type: 'reviewSubmissions', id: submission.id } }, appStoreVersion: { data: { type: 'appStoreVersions', id: versionId } } } } });
  }
  const ready = await api('GET', 'reviewSubmissions/' + submission.id);
  assert.equal(ready.data.attributes.state, 'READY_FOR_REVIEW');
  await api('PATCH', 'reviewSubmissions/' + submission.id, { data: { type: 'reviewSubmissions', id: submission.id, attributes: { submitted: true } } });
  const [final, finalVersion, finalBuild] = await Promise.all([
    api('GET', 'reviewSubmissions/' + submission.id),
    api('GET', 'appStoreVersions/' + versionId),
    api('GET', 'appStoreVersions/' + versionId + '/relationships/build'),
  ]);
  assert.equal(finalBuild.data.id, BUILD_ID);
  assert.equal(finalVersion.data.attributes.releaseType, 'AFTER_APPROVAL');
  const result = { at: new Date().toISOString(), appId: APP, bundle: 'com.kabijoux.app', version: VERSION, build: BUILD_NUMBER, buildId: BUILD_ID, submissionId: submission.id, submissionState: final.data.attributes.state, versionState: finalVersion.data.attributes.appStoreState, submittedDate: final.data.attributes.submittedDate, automaticRelease: true };
  fs.writeFileSync(RECEIPT, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result));
}
main().catch(error => { console.error(error.message); process.exitCode = 2; });
