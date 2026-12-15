"""Read ZIP directories without extracting projects or duplicating media."""
import json, pathlib, zipfile, re
root=pathlib.Path(__file__).resolve().parents[2]
out=root/'artifacts/home-adult-shortcut'
inventory=json.loads((out/'adult-local-media-inventory.json').read_text(encoding='utf-8'))
skus={p['sku'] for p in inventory['products'] if p['sku']}
rows=[]
for filename in inventory['archives']:
    if 'codemagic' in filename or 'android' in filename:
        rows.append({'archive':filename,'skipped':'NATIVE_BUILD_NOT_PHOTO_ACERVO'})
        continue
    with zipfile.ZipFile(root/filename) as archive:
        matches=[]
        for entry in archive.infolist():
            found=sorted(set(re.findall(r'310400\d{7}',entry.filename)) & skus)
            if found:
                matches.append({'entry':entry.filename,'skus':found,'bytes':entry.file_size,'image':bool(re.search(r'\.(jpg|jpeg|png|webp|avif)$',entry.filename,re.I))})
        rows.append({'archive':filename,'entries':len(archive.infolist()),'matches':matches})
(out/'adult-reference-archive-inventory.json').write_text(json.dumps({'readOnly':True,'extractedFiles':0,'archives':rows},ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({'archivesInspected':sum('matches'in r for r in rows),'matchingEntries':sum(len(r.get('matches',[])) for r in rows),'matchingImages':sum(sum(m['image'] for m in r.get('matches',[])) for r in rows),'extractedFiles':0}))
