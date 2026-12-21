"""Inspect ELF page alignment in place; never extract or duplicate the bundle."""
import json, struct, sys, zipfile

rows = []
with zipfile.ZipFile(sys.argv[1]) as bundle:
    for name in bundle.namelist():
        if not name.endswith('.so') or not any('/' + abi + '/' in name for abi in ('arm64-v8a', 'x86_64')):
            continue
        with bundle.open(name) as source:
            header = source.read(4096)
            if header[:4] != b'\x7fELF' or header[4] != 2 or header[5] != 1:
                raise ValueError('Unexpected 64-bit native format: ' + name)
            offset = struct.unpack_from('<Q', header, 32)[0]
            size, count = struct.unpack_from('<HH', header, 54)
            needed = offset + size * count
            if needed > len(header):
                header += source.read(needed - len(header))
            alignment = [struct.unpack_from('<Q', header, offset + i * size + 48)[0]
                         for i in range(count)
                         if struct.unpack_from('<I', header, offset + i * size)[0] == 1]
            rows.append({'library': name, 'loadAlignments': alignment,
                         'supports16Kb': bool(alignment) and all(x >= 16384 for x in alignment)})
report = {'librariesChecked': len(rows), 'passed': bool(rows) and all(r['supports16Kb'] for r in rows),
          'failures': [r for r in rows if not r['supports16Kb']]}
print(json.dumps(report))
sys.exit(0 if report['passed'] else 2)
