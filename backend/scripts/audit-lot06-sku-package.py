"""Read-only ZIP/CSV identity audit; never extracts or executes archive files."""
import csv, hashlib, io, json, pathlib, re, zipfile, sys, subprocess, shutil
root = pathlib.Path(__file__).resolve().parents[2]
out = root / 'artifacts/home-adult-shortcut'
archives = [pathlib.Path(r'C:\Users\bruno\Downloads') / name for name in ('Lote_06_SKU.zip', 'Lote_06_SKU (1).zip')]
def digest_file(path):
    h = hashlib.sha256()
    with path.open('rb') as f:
        for b in iter(lambda: f.read(1024 * 1024), b''): h.update(b)
    return h.hexdigest()
hashes = [digest_file(p) for p in archives]
assert hashes[0] == hashes[1], 'Two downloaded archives differ; inspect before choosing'
old = json.loads((out / 'lot06-image-inventory.json').read_text(encoding='utf-8'))
research = json.loads((out / 'lot06-source-research.json').read_text(encoding='utf-8'))['files']
applied = json.loads((out / 'lot06-private-import-receipt.json').read_text(encoding='utf-8'))['photos']
with zipfile.ZipFile(archives[0]) as z:
    entries = z.infolist()
    assert len({e.filename for e in entries}) == len(entries)
    assert all(not e.is_dir() and e.file_size < 25 * 1024 ** 2 for e in entries)
    assert sum(e.file_size for e in entries) < 1024 ** 3
    assert all(e.filename == 'Mapa_SKU.csv' or re.fullmatch(r'Campanhas/310400\d{7}\.(?:png|jpg|jpeg|webp)', e.filename) for e in entries)
    raw = z.read('Mapa_SKU.csv')
    try: text = raw.decode('utf-8-sig'); encoding = 'utf-8-sig'
    except UnicodeDecodeError: text = raw.decode('cp1252'); encoding = 'cp1252'
    rows = list(csv.DictReader(io.StringIO(text, newline=''), delimiter=';'))
    assert len(rows) == 137 and len({r['SKU'] for r in rows}) == 137
    assert set(r['Arquivo'] for r in rows) == set(z.namelist()) - {'Mapa_SKU.csv'}
    files = []
    for n, row in enumerate(rows, 1):
        sku, name = row['SKU'], row['Arquivo']
        assert re.fullmatch(r'310400\d{7}', sku) and pathlib.PurePosixPath(name).stem == sku
        data = z.read(name); sha = hashlib.sha256(data).hexdigest()
        assert sha == row['SHA256'].lower(), f'CSV hash differs: {sku}'
        prior = [p for p in applied if p['sku'] == sku]
        byte_matches = [p for p in research if p['campaignSha256'] == sha]
        imported_elsewhere = [p['sku'] for p in applied if p['campaignSha256'] == sha and p['sku'] != sku]
        classification = 'NEW_SOURCE_REQUIRES_COMPARISON'
        if prior: classification = 'ALREADY_IMPORTED_EXACT' if prior[0]['campaignSha256'] == sha else 'PRIOR_APPROVED_SKU_KEEP_CURRENT_GALLERY'
        if imported_elsewhere: classification = 'CONFLICT_WITH_PRIOR_SKU_BINDING'
        original = next((str(pathlib.Path(old['root']) / p['file']) for p in old['files'] if p['sha256'] == sha), None)
        files.append({'number': n, 'sku': sku, 'nameFromMap': row['Produto'], 'zipEntry': name, 'campaignSha256': sha, 'bytes': len(data), 'classification': classification, 'existingCampaignPath': original, 'previousInvestigations': [{'number': p['number'], 'sku': p['sku']} for p in byte_matches], 'priorConflictingSkus': imported_elsewhere})
report = {'at': __import__('datetime').datetime.now(__import__('datetime').timezone.utc).isoformat(), 'archive': str(archives[0]), 'archiveSha256': hashes[0], 'duplicateDownload': str(archives[1]), 'duplicateArchiveHashConfirmed': True, 'mapEncoding': encoding, 'mapSha256': hashlib.sha256(raw).hexdigest(), 'files': files, 'images': len(files), 'skus': len({p['sku'] for p in files}), 'sourceBytes': sum(p['bytes'] for p in files), 'originalsModified': False, 'filesExtracted': 0}
if '--extract-pending' in sys.argv:
    assert shutil.disk_usage(root).free >= 5 * 1024 ** 3
    pending = [p for p in files if p['classification'] != 'ALREADY_IMPORTED_EXACT']
    for p in pending:
        p['campaignPath'] = p['existingCampaignPath'] or str(root / 'artifacts/adult-media' / ('lot06-package-' + p['sku'] + '-' + p['campaignSha256'][:12] + pathlib.PurePosixPath(p['zipEntry']).suffix))
    outputs = [p['campaignPath'] for p in pending if not p['existingCampaignPath']]
    if outputs:
        code = "let s='';process.stdin.on('data',b=>s+=b);process.stdin.on('end',()=>require('./backend/scripts/lib/private-local-file.cjs').protectBatch(JSON.parse(s)));"
        subprocess.run(['node', '-e', code], input=json.dumps(outputs), text=True, cwd=root, check=True, capture_output=True)
    with zipfile.ZipFile(archives[0]) as z:
        for p in pending:
            target = pathlib.Path(p['campaignPath'])
            if not p['existingCampaignPath'] and target.stat().st_size == 0:
                target.write_bytes(z.read(p['zipEntry'])); report['filesExtracted'] += 1
            assert digest_file(target) == p['campaignSha256']
(out / 'lot06-sku-package-inventory.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
counts = {k: sum(p['classification'] == k for p in files) for k in sorted({p['classification'] for p in files})}
print(json.dumps({'images': len(files), 'skus': report['skus'], 'mapEncoding': encoding, 'duplicateArchivesIdentical': True, 'classifications': counts, 'newSkus': [p['sku'] for p in files if p['classification'] == 'NEW_SOURCE_REQUIRES_COMPARISON'], 'conflicts': [p for p in files if p['classification'] == 'CONFLICT_WITH_PRIOR_SKU_BINDING']}, ensure_ascii=False))
