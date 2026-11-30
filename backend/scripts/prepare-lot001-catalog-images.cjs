const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const sharp = require('sharp');

const backend = path.resolve(__dirname, '..');
const reviewDir = path.resolve(backend, '../artifacts/catalog-lot-001/review');
const outputDir = path.join(backend, 'data/catalog-lot-001/images');
const manifestFile = path.join(backend, 'data/bling-case-batch-01.json');
const indexFile = path.join(reviewDir, 'download-images-index.json');
const selectionFile = path.join(backend, 'data/catalog-lot-001/image-selection.json');
const discardedFile = path.join(backend, 'data/catalog-lot-001/discarded-download-images.json');

const selectedReviewIdByItem = {
  '01': '062', '02': '072', '03': '055', '04': '053', '05': '073', '06': '051',
  '07': '035', '08': '061', '09': '057', '10': '028', '11': '014', '12': '047',
  '13': '038', '14': '013', '15': '043', '16': '045', '17': '076', '18': '022',
  '19': '077', '20': '079', '21': '049', '22': '036', '23': '012', '24': '011',
  '25': '039', '26': '029', '27': '026', '28': '021', '29': '060', '30': '033',
  '31': '040', '32': '008', '33': '075', '34': '019', '35': '001', '36': '002',
  '37': '067', '38': '066', '39': '065', '40': '054', '41': '027', '42': '064',
  '43': '063', '44': '070', '45': '069', '46': '068', '47': '081',
};

const blocked = {
  '48': 'A imagem azul acinzentada não comprova visualmente o recorte fechado do iPhone XR.',
  '49': 'A imagem azul acinzentada não comprova visualmente o recorte aberto do iPhone XR.',
  '50': 'A imagem vermelha não comprova visualmente o recorte fechado do iPhone XR.',
};

function cameraType(item) {
  if (/ABERT[AO]/i.test(item.name)) return 'ABERTA';
  if (/FECHAD[AO]/i.test(item.name)) return 'FECHADA';
  return 'FECHADA';
}

function cleanColor(item) {
  return item.color.replace(/\s+(ABERTA|ABERTO|FECHADA|FECHADO)$/i, '').trim();
}

async function main() {
  const manifest = JSON.parse(await fs.readFile(manifestFile, 'utf8'));
  const index = JSON.parse(await fs.readFile(indexFile, 'utf8'));
  const byReviewId = new Map(index.records.map((record) => [record.reviewId, record]));
  await fs.mkdir(outputDir, { recursive: true });
  const selections = [];

  for (const item of manifest.items) {
    const reviewId = selectedReviewIdByItem[item.item];
    if (!reviewId) {
      selections.push({
        ...item,
        color: cleanColor(item),
        cameraType: cameraType(item),
        status: 'BLOQUEADO_DIVERGENCIA_VISUAL',
        reason: blocked[item.item] ?? 'Correspondência visual não confirmada.',
      });
      continue;
    }
    const source = byReviewId.get(reviewId);
    if (!source) throw new Error(`Imagem de revisão ${reviewId} não encontrada.`);
    const output = path.join(outputDir, `${item.sku}.webp`);
    const bytes = await sharp(source.file, { limitInputPixels: 25_000_000, failOn: 'error' })
      .rotate()
      .flatten({ background: '#ffffff' })
      .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
      .extend(await paddingFor(source.file))
      .toColourspace('srgb')
      .webp({ quality: 86, effort: 5 })
      .toBuffer();
    await fs.writeFile(output, bytes, { flag: 'w' });
    selections.push({
      ...item,
      color: cleanColor(item),
      cameraType: cameraType(item),
      status: 'IMAGEM_PRODUZIDA_VALIDADA_LOCALMENTE',
      reviewId,
      originalFile: source.file,
      originalSha256: source.sha256,
      selectedFile: path.relative(backend, output).replaceAll('\\', '/'),
      selectedSha256: crypto.createHash('sha256').update(bytes).digest('hex'),
    });
  }

  const selectedIds = new Set(Object.values(selectedReviewIdByItem));
  const discarded = index.records
    .filter((record) => !selectedIds.has(record.reviewId))
    .map((record) => ({
      reviewId: record.reviewId,
      originalFile: record.file,
      sha256: record.sha256,
      reason: index.duplicateGroups.some((group) => group.some((item) => item.reviewId === record.reviewId))
        ? 'DUPLICATA_EXATA_NAO_SELECIONADA'
        : 'VERSAO_NAO_SELECIONADA_OU_FORA_DO_LOTE',
      preserved: true,
    }));
  const result = {
    schemaVersion: 1,
    batchId: 'Lote 001',
    generatedAt: new Date().toISOString(),
    originalsPreserved: true,
    selectedCount: selections.filter((item) => item.status === 'IMAGEM_PRODUZIDA_VALIDADA_LOCALMENTE').length,
    blockedCount: selections.filter((item) => item.status.startsWith('BLOQUEADO')).length,
    items: selections,
  };
  await fs.writeFile(selectionFile, `${JSON.stringify(result, null, 2)}\n`);
  await fs.writeFile(discardedFile, `${JSON.stringify({ batchId: 'Lote 001', originalsPreserved: true, items: discarded }, null, 2)}\n`);
  console.log(JSON.stringify({ selected: result.selectedCount, blocked: result.blockedCount, discardedIndexed: discarded.length }));
}

async function paddingFor(file) {
  const metadata = await sharp(file).rotate().metadata();
  const scale = Math.min(1, 1200 / metadata.width, 1200 / metadata.height);
  const width = Math.round(metadata.width * scale);
  const height = Math.round(metadata.height * scale);
  return {
    left: Math.floor((1200 - width) / 2),
    right: Math.ceil((1200 - width) / 2),
    top: Math.floor((1200 - height) / 2),
    bottom: Math.ceil((1200 - height) / 2),
    background: '#ffffff',
  };
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
