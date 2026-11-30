const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { PrismaClient } = require('@prisma/client');
const { createClient } = require('@supabase/supabase-js');

const PROJECT_REF = 'sxohqngzypmxtmuulfoa';
const APPLY_APPROVAL = 'APPLY_KA_BIJOUX_LOT001_PRODUCTION';
const backend = path.resolve(__dirname, '..');
const selectionFile = path.join(backend, 'data/catalog-lot-001/image-selection.json');
const controlFile = path.join(backend, 'data/catalog-production-control.json');
const linkedFile = path.join(backend, 'data/linked-catalog-options.json');
const publicationFile = path.join(backend, 'data/catalog-lot-001/publication-record.json');
const backupDir = path.resolve(backend, '../artifacts/catalog-lot-001/production-backups');

function loadEnvironment() {
  return fs.readFile(path.join(backend, '.env'), 'utf8').then((raw) => {
    for (const line of raw.split(/\r?\n/)) {
      const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
      if (match && !process.env[match[1]]) process.env[match[1]] = match[2].trim().replace(/^['"]|['"]$/g, '');
    }
  });
}

const productId = (item) => `ka-lot001-${item.blingId}`;
const professionalColors = new Map([
  ['BORDÃ”', 'Bordô'], ['BORDÔ', 'Bordô'], ['VERDE AGUA', 'Verde água'],
  ['ROXO AÃ‡AI', 'Roxo açaí'], ['ROXO AÇAÍ', 'Roxo açaí'], ['LILAS ESCURO', 'Lilás escuro'],
  ['LILAS', 'Lilás'], ['AZUL PETROLEO', 'Azul petróleo'], ['PESSEGO', 'Pêssego'],
  ['AZUL ACIZENTADO', 'Azul acinzentado'], ['AZUL ACINZENTADO', 'Azul acinzentado'],
]);
const titleCase = (value) => professionalColors.get(value.toLocaleUpperCase('pt-BR')) ??
  value.toLocaleLowerCase('pt-BR').replace(/(^|\s)(\p{L})/gu, (_, space, char) => `${space}${char.toLocaleUpperCase('pt-BR')}`);
const modelName = (model) => model.replace(/^IP\s*/i, 'iPhone ').replace(/IP11PRO/i, 'iPhone 11 Pro').replace(/\s+/g, ' ').trim();
const slugPart = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function productData(item, publicUrl) {
  const model = modelName(item.model);
  const color = titleCase(item.color);
  const type = item.cameraType === 'ABERTA' ? 'aberta' : 'fechada';
  const title = `Capinha de silicone ${type} para ${model} — ${color}`;
  return {
    id: productId(item),
    name: title,
    slug: `capinha-silicone-${type}-${slugPart(model)}-${slugPart(color)}-${item.sku}`,
    description: `${title}. Capinha compatível com ${model}, com acabamento em silicone conforme o cadastro do Bling e proteção de câmera do tipo ${type}. Produto compatível, não fabricado pela Apple. Confira o modelo do aparelho, a cor e o tipo de recorte da câmera antes da compra.`,
    brand: 'KA Bijoux',
    benefits: `Ajuda a proteger o aparelho no uso diário. Recorte de câmera ${type}. Cor ${color}.`,
    careInstructions: 'Limpe com pano macio levemente umedecido. Não use produtos abrasivos e mantenha longe de calor excessivo.',
    packageContents: '1 capinha de silicone compatível com o modelo informado.',
    price: item.price,
    stock: item.historicalStock,
    active: true,
    isNew: true,
    sku: item.sku,
    blingId: String(item.blingId),
    importSource: 'BLING',
    enrichmentStatus: 'MANUAL_REVIEWED',
    publicationStatus: 'PUBLISHED',
    distributionChannels: ['WEB_FULL', 'GOOGLE_PLAY', 'ADMIN'],
    playStoreStatus: 'PLAY_ALLOWED',
    contentClassification: 'GENERAL',
    policyReviewStatus: 'APPROVED',
    policyReviewedAt: new Date(),
    policyReviewedBy: 'catalog-lot-001',
    fixedColor: color,
    searchTags: [...new Set(['capinha', 'capa', 'silicone', model.toLowerCase(), color.toLowerCase(), `camera ${type}`, item.sku])],
    categoryId: 'cat-capinhas',
    images: { create: [{ url: publicUrl, alt: title, order: 0 }] },
  };
}

function publicUrlFor(storagePath) {
  return `https://${PROJECT_REF}.supabase.co/storage/v1/object/public/products/${storagePath}`;
}

async function collect(selection, db) {
  const selected = selection.items.filter((item) => item.status === 'IMAGEM_PRODUZIDA_VALIDADA_LOCALMENTE');
  const existing = await db.product.findMany({
    where: { OR: [{ id: { in: selected.map(productId) } }, { sku: { in: selected.map((item) => item.sku) } }, { blingId: { in: selected.map((item) => String(item.blingId)) } }] },
    select: { id: true, sku: true, blingId: true, name: true, active: true, publicationStatus: true, images: { select: { url: true, order: true } } },
  });
  return { selected, existing };
}

async function preview(selection, db) {
  const { selected, existing } = await collect(selection, db);
  const conflicts = existing.filter((row) => row.id !== `ka-lot001-${row.blingId}` || !selected.some((item) => item.sku === row.sku && String(item.blingId) === row.blingId));
  const report = { projectRef: PROJECT_REF, selected: selected.length, blocked: selection.blockedCount, existing: existing.length, conflicts: conflicts.length };
  console.log(JSON.stringify(report));
  if (conflicts.length) throw new Error('Conflito de identidade encontrado; aplicação bloqueada.');
  return report;
}

async function apply(selection, db) {
  if (process.env.CATALOG_LOT001_APPROVAL !== APPLY_APPROVAL) throw new Error('Aprovação explícita do Lote 001 ausente.');
  const url = new URL(process.env.SUPABASE_URL);
  if (url.hostname !== `${PROJECT_REF}.supabase.co`) throw new Error('Projeto Supabase divergente.');
  const before = await collect(selection, db);
  if (before.existing.length) throw new Error('Aplicação inicial bloqueada: um SKU, ID Bling ou ID local já existe.');
  await fs.mkdir(backupDir, { recursive: true });
  const backupFile = path.join(backupDir, `pre-lot001-${Date.now()}.json`);
  await fs.writeFile(backupFile, `${JSON.stringify({ projectRef: PROJECT_REF, selected: before.selected.map(({ sku, blingId }) => ({ sku, blingId })), existing: before.existing }, null, 2)}\n`, { flag: 'wx' });

  const storage = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } }).storage.from('products');
  const uploaded = [];
  const urls = new Map();
  try {
    for (const item of before.selected) {
      const bytes = await fs.readFile(path.join(backend, item.selectedFile));
      const fingerprint = crypto.createHash('sha256').update(bytes).digest('hex');
      if (fingerprint !== item.selectedSha256) throw new Error(`Imagem alterada após revisão: ${item.sku}`);
      const storagePath = `catalog/products/${productId(item)}/gallery/${fingerprint}.webp`;
      const { error } = await storage.upload(storagePath, bytes, { contentType: 'image/webp', cacheControl: '31536000', upsert: false });
      if (error && String(error.statusCode ?? error.status) !== '409') throw new Error(`Storage recusou ${item.sku}: ${error.message}`);
      if (!error) uploaded.push(storagePath);
      urls.set(item.sku, publicUrlFor(storagePath));
    }

    await db.$transaction(async (tx) => {
      const category = await tx.category.findUnique({ where: { id: 'cat-capinhas' }, select: { id: true, active: true } });
      if (!category?.active) throw new Error('Categoria oficial de capinhas indisponível.');
      for (const item of before.selected) await tx.product.create({ data: productData(item, urls.get(item.sku)) });
    }, { isolationLevel: 'Serializable', timeout: 60_000 });
  } catch (error) {
    if (uploaded.length) await storage.remove(uploaded);
    throw error;
  }

  const created = await db.product.findMany({
    where: { id: { in: before.selected.map(productId) } },
    select: { id: true, sku: true, blingId: true, slug: true, active: true, publicationStatus: true, distributionChannels: true, playStoreStatus: true, images: { select: { url: true, order: true } } },
  });
  if (created.length !== before.selected.length || created.some((row) => !row.active || row.publicationStatus !== 'PUBLISHED' || row.images.length !== 1)) {
    throw new Error('Verificação pós-publicação falhou.');
  }
  await persistRecords(selection, created, urls, backupFile);
  console.log(JSON.stringify({ organized: 50, imagesUsed: before.selected.length, published: created.length, blocked: selection.blockedCount, backupFile }));
}

async function persistRecords(selection, created, urls, backupFile) {
  const bySku = new Map(created.map((row) => [row.sku, row]));
  const record = {
    schemaVersion: 1, batchId: 'Lote 001', projectRef: PROJECT_REF, publishedAt: new Date().toISOString(), backupFile,
    items: selection.items.map((item) => {
      const product = bySku.get(item.sku);
      return { item: item.item, sku: item.sku, blingId: String(item.blingId), model: item.model, color: item.color, cameraType: item.cameraType,
        selectedFile: item.selectedFile ?? null, originalFile: item.originalFile ?? null, publicUrl: product ? urls.get(item.sku) : null,
        productId: product?.id ?? null, slug: product?.slug ?? null,
        status: product ? 'PUBLICADO_SITE_IOS_ANDROID' : item.status, reason: item.reason ?? null,
        blingImageStatus: 'PENDENTE_TOKEN_INTEGRACAO_EXISTENTE' };
    }),
  };
  await fs.writeFile(publicationFile, `${JSON.stringify(record, null, 2)}\n`);

  const currentGroups = JSON.parse(await fs.readFile(linkedFile, 'utf8'));
  const lotIds = new Set(record.items.map(({ productId: id }) => id).filter(Boolean));
  const preserved = currentGroups.filter((group) => !group.options.some(({ id }) => lotIds.has(id)));
  const families = [
    ['IP 13', 'FECHADA'], ['IP 13', 'ABERTA'], ['IP 13 PRO MAX', 'FECHADA'],
    ['IP11PRO', 'FECHADA'], ['IP11PRO', 'ABERTA'], ['IP XR', 'FECHADA'], ['IP XR', 'ABERTA'],
  ];
  for (const [model, cameraType] of families) {
    const items = record.items.filter((item) => item.productId && item.model === model && item.cameraType === cameraType);
    if (items.length < 2) continue;
    preserved.push({
      blingParentId: Number(items[0].blingId),
      name: `Capinha de silicone ${cameraType === 'ABERTA' ? 'aberta' : 'fechada'} para ${modelName(model)}`,
      options: items.map((item) => ({ id: item.productId, sku: item.sku, label: titleCase(item.color), photo: item.publicUrl })),
    });
  }
  await fs.writeFile(linkedFile, `${JSON.stringify(preserved, null, 2)}\n`);

  const control = JSON.parse(await fs.readFile(controlFile, 'utf8'));
  control.updatedAt = new Date().toISOString();
  for (const item of control.items.filter((entry) => entry.batchId === 'Lote 001')) {
    const published = record.items.find((entry) => entry.sku === item.sku);
    item.imageFile = published?.selectedFile ?? null;
    item.imagePublicUrl = published?.publicUrl ?? null;
    item.productId = published?.productId ?? null;
    item.status.imagemPendente = !published?.productId;
    item.status.imagemProduzida = Boolean(published?.selectedFile);
    item.status.correcaoNecessaria = !published?.productId;
    item.status.imagemAprovada = Boolean(published?.productId);
    item.status.imagemVinculadaAoBling = false;
    item.status.publicadoNoSite = Boolean(published?.productId);
    item.status.disponivelNoAplicativo = Boolean(published?.productId);
    item.imageStatus = published?.productId ? 'APROVADA_PUBLICADA_SUPABASE' : 'CORRECAO_NECESSARIA';
  }
  await fs.writeFile(controlFile, `${JSON.stringify(control, null, 2)}\n`);
}

async function main() {
  const operation = process.argv[2];
  if (!['preview', 'apply-production'].includes(operation)) throw new Error('Use preview ou apply-production.');
  await loadEnvironment();
  const selection = JSON.parse(await fs.readFile(selectionFile, 'utf8'));
  const db = new PrismaClient({ datasourceUrl: process.env.DATABASE_URL });
  try {
    await preview(selection, db);
    if (operation === 'apply-production') await apply(selection, db);
  } finally {
    await db.$disconnect();
  }
}

if (require.main === module) main().catch((error) => { console.error(error.message); process.exitCode = 1; });

module.exports = { productData, productId, titleCase };
