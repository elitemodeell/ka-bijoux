const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { PrismaClient } = require('@prisma/client');
const { createClient } = require('@supabase/supabase-js');

const PROJECT_REF = 'sxohqngzypmxtmuulfoa';
const APPLY_APPROVAL = 'APPLY_KA_BIJOUX_LOT002_40_PRODUCTION';
const backend = path.resolve(__dirname, '..');
const selectionFile = path.join(backend, 'data/catalog-lot-002/image-selection.json');
const controlFile = path.join(backend, 'data/catalog-production-control.json');
const publicationFile = path.join(backend, 'data/catalog-lot-002/publication-record.json');
const backupDir = path.resolve(backend, '../artifacts/catalog-lot-002/production-backups');

async function loadEnvironment() {
  const raw = await fs.readFile(path.join(backend, '.env'), 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].trim().replace(/^['"]|['"]$/g, '');
  }
}

const productId = (item) => `ka-lot002-${item.blingId}`;
const slugPart = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const titleCase = (value) => value.toLocaleLowerCase('pt-BR').replace(/(^|\s)(\p{L})/gu, (_, space, char) => `${space}${char.toLocaleUpperCase('pt-BR')}`);

function displayModel(value) {
  const normalized = value.trim().toUpperCase();
  const known = { IP11: 'iPhone 11', IP12: 'iPhone 12', IP12PRO: 'iPhone 12 Pro', IP12PM: 'iPhone 12 Pro Max', IP12MINI: 'iPhone 12 Mini' };
  return known[normalized] ?? normalized.replace(/^IP\s*/, 'iPhone ').replace(/\s+/g, ' ').trim();
}

function commercialContent(item) {
  if (item.category === 'Capinhas') {
    const model = displayModel(item.compatibleModel);
    const color = titleCase(item.color.replace(/\s+ABERTA$/i, ''));
    const title = `Capinha de silicone para ${model} — ${color}`;
    return {
      title,
      description: `${title}. Modelo compatível com o aparelho informado. Produto compatível, não fabricado pela Apple. Confira o modelo e a cor antes da compra.`,
      fixedColor: color,
      tags: ['capinha', 'capa', 'silicone', model.toLowerCase(), color.toLowerCase()],
    };
  }
  if (item.category === 'Películas') {
    const title = titleCase(item.name.replace(/\bIP\b/gi, 'iPhone').replace(/\bPELIC\.?\b/gi, 'Película'));
    return {
      title,
      description: `${title}. Compatibilidade conforme o modelo indicado no cadastro. Confira o modelo do aparelho antes da compra.`,
      fixedColor: null,
      tags: ['película', item.compatibleModel.toLowerCase()],
    };
  }
  const title = titleCase(item.name.replace(/\bP\/\b/gi, 'para').replace(/\bD\/\b/gi, 'de'));
  return {
    title,
    description: `${title}. Produto identificado conforme o cadastro comercial existente. Confira conectores, formato e compatibilidade mostrados na imagem antes da compra.`,
    fixedColor: null,
    tags: [item.category.toLowerCase(), item.compatibleModel.toLowerCase()],
  };
}

function productData(item, publicUrl) {
  const content = commercialContent(item);
  return {
    id: productId(item),
    name: content.title,
    slug: `${slugPart(content.title)}-${item.sku}`,
    description: content.description,
    brand: 'KA Bijoux',
    price: item.historicalPrice,
    stock: item.historicalStock,
    active: true,
    featured: false,
    isNew: true,
    sku: item.sku,
    blingId: String(item.blingId),
    importSource: 'BLING',
    enrichmentStatus: 'NEEDS_MANUAL_REVIEW',
    publicationStatus: 'PUBLISHED',
    distributionChannels: ['WEB_FULL', 'GOOGLE_PLAY', 'ADMIN'],
    playStoreStatus: 'PLAY_ALLOWED',
    playStoreReviewedAt: new Date(),
    playStoreReviewedBy: 'catalog-lot-002',
    playStoreReviewNotes: 'Imagem conferida; preço e estoque históricos pendentes de atualização pelo Bling.',
    contentClassification: 'GENERAL',
    policyReviewStatus: 'APPROVED',
    policyReviewedAt: new Date(),
    policyReviewedBy: 'catalog-lot-002',
    researchNotes: 'Preço e estoque históricos do levantamento do Lote 002. Atualização comercial pelo Bling pendente.',
    importedAt: new Date(),
    purchaseMode: null,
    fixedColor: content.fixedColor,
    searchTags: [...new Set([...content.tags, item.sku])],
    categoryId: 'cat-capinhas',
    images: { create: [{ url: publicUrl, alt: content.title, order: 0 }] },
  };
}

function publicUrlFor(storagePath) {
  return `https://${PROJECT_REF}.supabase.co/storage/v1/object/public/products/${storagePath}`;
}

async function collect(selection, db) {
  const selected = selection.items.filter((item) => item.status === 'IMAGEM_PRODUZIDA_VALIDADA_LOCALMENTE');
  const existing = await db.product.findMany({
    where: { OR: [{ id: { in: selected.map(productId) } }, { sku: { in: selected.map((item) => item.sku) } }, { blingId: { in: selected.map((item) => String(item.blingId)) } }] },
    select: { id: true, sku: true, blingId: true, name: true, active: true, publicationStatus: true },
  });
  return { selected, existing };
}

async function preview(selection, db) {
  const { selected, existing } = await collect(selection, db);
  const excluded = new Set(selection.explicitlyExcluded);
  if (selected.length !== 40) throw new Error(`Esperados 40 itens; encontrados ${selected.length}.`);
  if (selected.some((item) => excluded.has(item.sequence))) throw new Error('Item excluído presente na seleção.');
  const report = { projectRef: PROJECT_REF, selected: selected.length, existing: existing.length, conflicts: existing.length };
  console.log(JSON.stringify(report));
  if (existing.length) throw new Error('Conflito por ID local, SKU ou ID Bling; aplicação bloqueada.');
  return report;
}

async function apply(selection, db) {
  if (process.env.CATALOG_LOT002_APPROVAL !== APPLY_APPROVAL) throw new Error('Aprovação explícita do Lote 002 ausente.');
  const url = new URL(process.env.SUPABASE_URL);
  if (url.hostname !== `${PROJECT_REF}.supabase.co`) throw new Error('Projeto Supabase divergente.');
  const before = await collect(selection, db);
  if (before.existing.length) throw new Error('Aplicação bloqueada por conflito de identidade.');
  const category = await db.category.findUnique({ where: { id: 'cat-capinhas' }, select: { id: true, active: true } });
  if (!category?.active) throw new Error('Categoria oficial de acessórios de celular indisponível.');
  await fs.mkdir(backupDir, { recursive: true });
  const backupFile = path.join(backupDir, `pre-lot002-${Date.now()}.json`);
  await fs.writeFile(backupFile, `${JSON.stringify({ projectRef: PROJECT_REF, selected: before.selected.map(({ sequence, sku, blingId }) => ({ sequence, sku, blingId })), existing: before.existing }, null, 2)}\n`, { flag: 'wx' });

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
      if (error) throw new Error(`Storage recusou ${item.sku}: ${error.message}`);
      uploaded.push(storagePath);
      urls.set(item.sku, publicUrlFor(storagePath));
    }

    await db.$transaction(async (tx) => {
      for (const item of before.selected) await tx.product.create({ data: productData(item, urls.get(item.sku)) });
    }, { isolationLevel: 'Serializable', timeout: 60_000 });
  } catch (error) {
    if (uploaded.length) await storage.remove(uploaded);
    throw error;
  }

  const created = await db.product.findMany({
    where: { id: { in: before.selected.map(productId) } },
    select: { id: true, sku: true, blingId: true, slug: true, active: true, price: true, stock: true, publicationStatus: true, distributionChannels: true, playStoreStatus: true, images: { select: { url: true, order: true } } },
  });
  const invalid = created.filter((row) => !row.active || row.publicationStatus !== 'PUBLISHED' || row.playStoreStatus !== 'PLAY_ALLOWED' || !row.distributionChannels.includes('WEB_FULL') || !row.distributionChannels.includes('GOOGLE_PLAY') || row.images.length !== 1);
  if (created.length !== 40 || invalid.length) throw new Error(`Verificação pós-publicação falhou: criados=${created.length}, inválidos=${invalid.length}.`);
  await persistRecords(selection, created, urls, backupFile);
  console.log(JSON.stringify({ published: created.length, imagesUsed: uploaded.length, backupFile }));
}

async function persistRecords(selection, created, urls, backupFile) {
  const bySku = new Map(created.map((row) => [row.sku, row]));
  const record = {
    schemaVersion: 1, batchId: 'Lote 002', projectRef: PROJECT_REF,
    publishedAt: new Date().toISOString(), backupFile,
    commercialDataStatus: 'HISTORICO_REQUER_ATUALIZACAO_BLING',
    items: selection.items.map((item) => {
      const product = bySku.get(item.sku);
      return { sequence: item.sequence, sku: item.sku, blingId: String(item.blingId), name: product ? commercialContent(item).title : item.name,
        originalFile: item.originalFile, selectedFile: item.selectedFile, selectedSha256: item.selectedSha256,
        publicUrl: product ? urls.get(item.sku) : null, productId: product?.id ?? null, slug: product?.slug ?? null,
        historicalPrice: item.historicalPrice, historicalStock: item.historicalStock,
        status: product ? 'PUBLICADO_SITE_IOS_ANDROID' : 'NAO_PUBLICADO' };
    }),
  };
  await fs.writeFile(publicationFile, `${JSON.stringify(record, null, 2)}\n`);

  const control = JSON.parse(await fs.readFile(controlFile, 'utf8'));
  control.updatedAt = new Date().toISOString();
  for (const entry of control.items.filter((item) => item.batch === 'Lote 002')) {
    const published = record.items.find((item) => item.sku === entry.sku && item.productId);
    if (!published) continue;
    entry.imageFile = published.selectedFile;
    entry.imagePublicUrl = published.publicUrl;
    entry.productId = published.productId;
    entry.imageStatus = 'APROVADA_PUBLICADA_SUPABASE';
    entry.commercialDataStatus = 'HISTORICO_REQUER_VALIDACAO_ATUAL';
    entry.status.imagemPendente = false;
    entry.status.imagemProduzida = true;
    entry.status.correcaoNecessaria = false;
    entry.status.imagemAprovada = true;
    entry.status.imagemVinculadaBling = false;
    entry.status.publicadoSite = true;
    entry.status.disponivelAplicativo = true;
  }
  await fs.writeFile(controlFile, `${JSON.stringify(control, null, 2)}\n`);
}

async function repairMetadata(selection, db) {
  if (process.env.CATALOG_LOT002_APPROVAL !== APPLY_APPROVAL) throw new Error('Aprovação explícita do Lote 002 ausente.');
  const selected = selection.items.filter((item) => item.status === 'IMAGEM_PRODUZIDA_VALIDADA_LOCALMENTE');
  const current = await db.product.findMany({ where: { id: { in: selected.map(productId) } }, select: { id: true, sku: true, blingId: true } });
  if (current.length !== 40) throw new Error(`Reparo bloqueado: esperados 40 produtos publicados; encontrados ${current.length}.`);
  const byId = new Map(current.map((row) => [row.id, row]));
  if (selected.some((item) => byId.get(productId(item))?.sku !== item.sku || byId.get(productId(item))?.blingId !== String(item.blingId))) {
    throw new Error('Reparo bloqueado por divergência de identidade.');
  }
  await db.$transaction(async (tx) => {
    for (const item of selected) {
      const content = commercialContent(item);
      await tx.product.update({
        where: { id: productId(item) },
        data: {
          name: content.title,
          slug: `${slugPart(content.title)}-${item.sku}`,
          description: content.description,
          fixedColor: content.fixedColor,
          searchTags: [...new Set([...content.tags, item.sku])],
          playStoreReviewNotes: 'Imagem conferida; preço e estoque históricos pendentes de atualização pelo Bling.',
          researchNotes: 'Preço e estoque históricos do levantamento do Lote 002. Atualização comercial pelo Bling pendente.',
        },
      });
      await tx.productImage.updateMany({ where: { productId: productId(item) }, data: { alt: content.title } });
    }
  }, { isolationLevel: 'Serializable', timeout: 60_000 });
  const record = JSON.parse(await fs.readFile(publicationFile, 'utf8'));
  for (const row of record.items) {
    const item = selected.find((candidate) => candidate.sku === row.sku);
    if (!item || !row.productId) continue;
    row.name = commercialContent(item).title;
    row.slug = `${slugPart(row.name)}-${row.sku}`;
  }
  record.metadataRepairedAt = new Date().toISOString();
  await fs.writeFile(publicationFile, `${JSON.stringify(record, null, 2)}\n`);
  console.log(JSON.stringify({ metadataRepaired: selected.length }));
}

async function auditPublished(selection, db) {
  const selected = selection.items.filter((item) => item.status === 'IMAGEM_PRODUZIDA_VALIDADA_LOCALMENTE');
  const rows = await db.product.findMany({
    where: { id: { in: selected.map(productId) } },
    select: { id: true, sku: true, name: true, active: true, publicationStatus: true, distributionChannels: true, playStoreStatus: true, purchaseMode: true, images: { select: { alt: true } } },
  });
  const invalid = rows.filter((row) => !row.active || row.publicationStatus !== 'PUBLISHED' || row.playStoreStatus !== 'PLAY_ALLOWED' || row.purchaseMode !== null || !row.distributionChannels.includes('WEB_FULL') || !row.distributionChannels.includes('GOOGLE_PLAY') || row.images.length !== 1 || row.images[0].alt !== row.name);
  const lot001Preserved = await db.product.count({ where: { id: { startsWith: 'ka-lot001-' } } });
  const excludedPublished = await db.product.count({ where: { sku: { in: ['3104000005591', '3104000005590', '3104000005557', '3104000001382'] } } });
  console.log(JSON.stringify({ lot002: rows.length, activePublished: rows.filter((row) => row.active && row.publicationStatus === 'PUBLISHED').length, web: rows.filter((row) => row.distributionChannels.includes('WEB_FULL')).length, app: rows.filter((row) => row.distributionChannels.includes('GOOGLE_PLAY')).length, images: rows.filter((row) => row.images.length === 1).length, invalid: invalid.map((row) => row.sku), lot001Preserved, excludedPublished, sample: rows.slice(0, 3).map(({ sku, name }) => ({ sku, name })) }));
}

async function main() {
  const operation = process.argv[2];
  if (!['preview', 'apply-production', 'repair-metadata', 'audit-published'].includes(operation)) throw new Error('Use preview, apply-production, repair-metadata ou audit-published.');
  await loadEnvironment();
  const selection = JSON.parse(await fs.readFile(selectionFile, 'utf8'));
  const db = new PrismaClient({ datasourceUrl: process.env.DATABASE_URL });
  try {
    if (operation === 'repair-metadata') await repairMetadata(selection, db);
    else if (operation === 'audit-published') await auditPublished(selection, db);
    else {
      await preview(selection, db);
      if (operation === 'apply-production') await apply(selection, db);
    }
  } finally {
    await db.$disconnect();
  }
}

if (require.main === module) main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});

module.exports = { productData, productId, commercialContent };
