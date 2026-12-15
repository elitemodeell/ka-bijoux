// Operates on existing official records only. No user allowlist, synthetic
// catalogue, new media, inventory changes, Apple approval claims or new flags.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { createClient } = require('@supabase/supabase-js');
const { context } = require('./adult-commercial-context.cjs');
const { reader } = require('./lib/adult-official-bling-reader.cjs');
const { protect } = require('./lib/private-local-file.cjs');
const skus = ['3104000004310', '3104000004311'];
const sha = b => createHash('sha256').update(b).digest('hex');
const json = v => JSON.stringify(v);
const note = 'Revisão interna KA autorizada pelo responsável: dois desodorantes de higiene, fotografias de embalagens sem conteúdo explícito, identidade e saldo conferidos no Bling. Não representa aprovação individual pela Apple. Somente APP_STORE após comprovação Didit válida; demais produtos e canais permanecem bloqueados.';
async function main() {
  const ctx = context(), { root, out, env, db } = ctx;
  const receiptFile = path.join(out, 'ios-official-hygiene-release.json');
  const apply = process.argv.includes('--apply');
  try {
    assert(!apply || !fs.existsSync(receiptFile), 'An existing release receipt must be inspected, not overwritten');
    const read = await reader(ctx);
    const products = await db.product.findMany({ where: { sku: { in: skus } }, include: { images: { orderBy: { order: 'asc' } }, variations: true } });
    assert.equal(products.length, 2);
    const manifest = JSON.parse(fs.readFileSync(path.join(out, 'adult-image-correction-manifest.json')));
    const storage = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } }).storage;
    const bucket = await storage.getBucket('adult-products-private');
    assert(!bucket.error && bucket.data.public === false);
    const plans = [];
    for (const p of products) {
      assert.equal(p.variations.length, 0); assert.equal(Number(p.price), 17); assert.equal(p.stock, 1);
      assert.equal(p.categoryId, 'cat-sex-shop'); assert.equal(p.subcategoryId, 'sub-desodorantes');
      assert.equal(p.policyReviewStatus, 'REVIEW_REQUIRED'); assert.equal(p.contentClassification, 'REVIEW_REQUIRED');
      assert(p.images.length === 1 && !p.active && p.purchaseMode === 'REVIEW');
      const d = await read('/produtos/' + p.blingId);
      assert.equal(d.codigo, p.sku); assert.equal(String(d.id), p.blingId);
      assert.equal(d.situacao, 'A'); assert.equal(d.formato, 'S');
      assert.equal(d.preco, Number(p.price)); assert.equal(d.estoque.saldoVirtualTotal, p.stock);
      const a = manifest.products.find(x => x.sku === p.sku);
      assert.equal(a.visualQA, 'NO_VISIBLE_DIVERGENCE_OBSERVED');
      const original = fs.readFileSync(path.join(root, 'artifacts/adult-media/original-' + p.sku + '.png'));
      assert.equal(sha(original), a.originalSha256);
      const source = d.midia.imagens.internas[0].link, sourceUrl = new URL(source);
      assert.equal(sourceUrl.protocol, 'https:'); assert.equal(sourceUrl.hostname, 'orgbling.s3.amazonaws.com');
      const response = await fetch(source, { redirect: 'error', signal: AbortSignal.timeout(25000) });
      assert(response.ok && Number(response.headers.get('content-length')) <= 8 * 1024 * 1024);
      const bytes = Buffer.from(await response.arrayBuffer()); assert(bytes.length <= 8 * 1024 * 1024);
      assert.equal(sha(bytes), a.originalSha256, 'Current exact-SKU source changed');
      const corrected = fs.readFileSync(path.join(root, a.path)); assert.equal(sha(corrected), a.sha256);
      const mediaId = `${p.id}~gallery~${a.sha256}`;
      assert.equal(p.images[0].url, '/api/adult/media/' + mediaId);
      const m = await db.adultMedia.findUniqueOrThrow({ where: { id: mediaId } });
      assert.equal(m.productId, p.id); assert.equal(m.bucket, 'adult-products-private'); assert(m.sourceRetiredAt);
      const download = await storage.from(m.bucket).download(m.objectPath);
      assert(!download.error); assert.equal(sha(Buffer.from(await download.data.arrayBuffer())), a.sha256);
      const holds = await db.$queryRaw`SELECT product_id FROM ka_catalog_private.commercial_holds WHERE released_at IS NULL AND (product_id=${p.id} OR sku=${p.sku} OR bling_id=${p.blingId})`;
      assert.equal(holds.length, 0, 'A real commercial hold remains');
      plans.push({ p, source, a, proof: { sku: p.sku, blingId: p.blingId, price: d.preco, stock: d.estoque.saldoVirtualTotal, active: true, format: 'S', observedAt: new Date().toISOString(), source: 'official-backend-Bling' } });
      await new Promise(r => setTimeout(r, 450));
    }
    const report = { at: new Date().toISOString(), apply, catalogue: 'OFFICIAL', customerAuthorization: 'EXISTING_VALID_DIDIT_EVIDENCE', userAllowlistCreated: false, products: plans.map(({ p, a }) => ({ id: p.id, sku: p.sku, name: p.name, price: Number(p.price), stock: p.stock, originalSha256: a.originalSha256, officialPhotoSha256: a.sha256, privatePhotoVerified: true })), appleIndividualApprovalClaimed: false, pricesChanged: false, stockChanged: false, galleriesChanged: false, globalFlagsChanged: false, androidChanged: false };
    if (!apply) { fs.writeFileSync(path.join(out, 'ios-official-hygiene-release-plan.json'), JSON.stringify(report, null, 2)); console.log(json(report)); return; }
    const before = await db.product.findMany({ include: { images: { orderBy: { id: 'asc' } }, variations: { orderBy: { id: 'asc' } } } });
    const snapshot = path.join(root, 'artifacts/adult-media/ios-official-hygiene-before.json');
    assert(!fs.existsSync(snapshot)); protect(snapshot); fs.writeFileSync(snapshot, json(before));
    await db.$transaction(async tx => {
      for (const { p, source, a, proof } of plans) {
        const current = await tx.product.findUniqueOrThrow({ where: { id: p.id } }); assert.equal(current.updatedAt.toISOString(), p.updatedAt.toISOString());
        // Satisfy the existing photo provenance gate with verified source bytes;
        // do not disable or rewrite its trigger or alter any photograph.
        await tx.$executeRaw`INSERT INTO ka_catalog_private.photo_publication_approvals (product_id,bling_id,sku,original_photo_url,original_photo_sha256,provenance_evidence,approved_image_urls,fidelity_evidence) VALUES (${p.id},${p.blingId},${p.sku},${source},${a.originalSha256},${'Exact SKU current authorized Bling photo bytes matched; user-authorized official KA catalogue photographs.'},${p.images.map(i => i.url)}::text[],${'Original and preserved corrected packaging visually compared; no material divergence observed. No price, stock or photo modification.'}) ON CONFLICT (product_id) DO UPDATE SET original_photo_url=EXCLUDED.original_photo_url,original_photo_sha256=EXCLUDED.original_photo_sha256,provenance_evidence=EXCLUDED.provenance_evidence,approved_image_urls=EXCLUDED.approved_image_urls,fidelity_evidence=EXCLUDED.fidelity_evidence,approved_at=now(),revoked_at=NULL`;
        const updated = await tx.product.update({ where: { id: p.id }, data: { active: true, publicationStatus: 'PUBLISHED', purchaseMode: 'SINGLE', contentClassification: 'ADULT_PRODUCT', policyReviewStatus: 'APPROVED', appStoreStatus: 'PLAY_ALLOWED', distributionChannels: ['ADMIN', 'APP_STORE'], policyReviewedAt: new Date(), policyReviewedBy: 'KA delegated catalogue review', policyReviewNotes: note,
          description: `Desodorante íntimo ${p.sku.endsWith('4310') ? 'Doce Paixão' : 'Tutti Frutti'}. Uma unidade na apresentação fotografada. Consulte na embalagem as orientações de uso e conservação do fabricante.` } });
        assert(updated.active && updated.publicationStatus === 'PUBLISHED' && updated.purchaseMode === 'SINGLE');
        assert.equal(String(updated.price), String(p.price)); assert.equal(updated.stock, p.stock);
        await tx.adminAuditLog.create({ data: { action: 'ADULT_BLING_RECONCILED', resource: 'PRODUCT', resourceId: p.id, metadata: { proof, inventoryChanged: false, operator: 'User-delegated KA review' } } });
        await tx.adminAuditLog.create({ data: { action: 'APP_STORE_COMPATIBILITY_RELEASE', resource: 'PRODUCT', resourceId: p.id, metadata: { note, oldDescription: p.description, originalPhotoSha256: a.originalSha256, preservedGallerySha256: a.sha256, appleApprovalClaimed: false, existingAgeProofRequired: true, otherChannelsReleased: false } } });
      }
      for (const id of ['cat-sex-shop', 'sub-desodorantes']) {
        await tx.category.update({ where: { id }, data: { distributionChannels: ['ADMIN', 'APP_STORE'], appStoreStatus: 'PLAY_ALLOWED', contentClassification: 'ADULT_PRODUCT', policyReviewStatus: 'APPROVED', policyReviewedAt: new Date(), policyReviewedBy: 'KA delegated catalogue review', policyReviewNotes: note } });
        await tx.adminAuditLog.create({ data: { action: 'APP_STORE_COMPATIBILITY_RELEASE', resource: 'CATEGORY', resourceId: id, metadata: { note, productApprovalsIndependent: true, otherProductsRemainBlocked: true } } });
      }
    }, { isolationLevel: 'Serializable', timeout: 30000 });
    const after = await db.product.findMany({ include: { images: { orderBy: { id: 'asc' } }, variations: { orderBy: { id: 'asc' } } } });
    assert.equal(before.length, after.length);
    for (const b of before) {
      const a = after.find(x => x.id === b.id); assert(a);
      assert.equal(json(a.images), json(b.images)); assert.equal(json(a.variations), json(b.variations));
      assert.equal(String(a.price), String(b.price)); assert.equal(String(a.promotionalPrice), String(b.promotionalPrice)); assert.equal(a.stock, b.stock);
      if (!skus.includes(b.sku)) assert.equal(json(a), json(b), 'Unrelated product changed');
    }
    report.applied = 2; report.allProductGalleriesVerifiedUnchanged = true; report.allProductPricesAndStocksVerifiedUnchanged = true; report.otherProductsVerifiedUnchanged = true;
    fs.writeFileSync(receiptFile, JSON.stringify(report, null, 2)); console.log(json(report));
  } finally { await db.$disconnect(); }
}
main().catch(e => { console.error(JSON.stringify({ stopped: true, error: e.name, code: e.code, message: e.name === 'AssertionError' ? e.message : 'Release failed; inspect existing records before retry.' })); process.exitCode = 2; });
