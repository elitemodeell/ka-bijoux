const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const sharp = require('sharp');

const downloads = path.join(os.homedir(), 'Downloads');
const output = path.resolve(__dirname, '../../artifacts/catalog-lot-001/review');
const extensions = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif', '.heic']);
const excluded = /zuno|indm-grid|neon|futurista/i;

const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
}[char]));

async function main() {
  const entries = await fs.readdir(downloads, { withFileTypes: true });
  const candidates = entries
    .filter((entry) => entry.isFile() && extensions.has(path.extname(entry.name).toLowerCase()) && !excluded.test(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, 'pt-BR'));

  await fs.mkdir(output, { recursive: true });
  const records = [];
  for (let index = 0; index < candidates.length; index += 1) {
    const name = candidates[index];
    const file = path.join(downloads, name);
    const data = await fs.readFile(file);
    const metadata = await sharp(data).metadata();
    records.push({
      reviewId: String(index + 1).padStart(3, '0'),
      name,
      file,
      sha256: crypto.createHash('sha256').update(data).digest('hex'),
      width: metadata.width,
      height: metadata.height,
      bytes: data.length,
    });
  }

  const cellWidth = 360;
  const cellHeight = 420;
  const imageHeight = 340;
  const columns = 4;
  const perSheet = 20;
  for (let offset = 0; offset < records.length; offset += perSheet) {
    const page = records.slice(offset, offset + perSheet);
    const rows = Math.ceil(page.length / columns);
    const canvas = sharp({
      create: { width: columns * cellWidth, height: rows * cellHeight, channels: 3, background: '#f3f4f6' },
    });
    const composites = [];
    for (let position = 0; position < page.length; position += 1) {
      const record = page[position];
      const left = (position % columns) * cellWidth;
      const top = Math.floor(position / columns) * cellHeight;
      const image = await sharp(record.file)
        .rotate()
        .resize(cellWidth - 20, imageHeight - 20, { fit: 'contain', background: '#ffffff' })
        .flatten({ background: '#ffffff' })
        .jpeg({ quality: 82 })
        .toBuffer();
      const label = Buffer.from(`<svg width="${cellWidth}" height="80">
        <rect width="100%" height="100%" fill="#ffffff"/>
        <text x="10" y="24" font-family="Arial" font-size="20" font-weight="700" fill="#111827">${record.reviewId}</text>
        <text x="10" y="48" font-family="Arial" font-size="12" fill="#374151">${esc(record.name.slice(0, 48))}</text>
        <text x="10" y="66" font-family="Arial" font-size="11" fill="#6b7280">${record.width}x${record.height} · ${record.sha256.slice(0, 10)}</text>
      </svg>`);
      composites.push({ input: image, left: left + 10, top: top + 10 });
      composites.push({ input: label, left, top: top + imageHeight });
    }
    const pageNumber = String(Math.floor(offset / perSheet) + 1).padStart(2, '0');
    await canvas.composite(composites).jpeg({ quality: 88 }).toFile(path.join(output, `contact-sheet-${pageNumber}.jpg`));
  }

  const duplicateGroups = Object.values(Object.groupBy(records, (record) => record.sha256))
    .filter((group) => group.length > 1)
    .map((group) => group.map(({ reviewId, name }) => ({ reviewId, name })));
  await fs.writeFile(path.join(output, 'download-images-index.json'), `${JSON.stringify({ records, duplicateGroups }, null, 2)}\n`);
  console.log(JSON.stringify({ candidates: records.length, sheets: Math.ceil(records.length / perSheet), duplicateGroups: duplicateGroups.length }));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
