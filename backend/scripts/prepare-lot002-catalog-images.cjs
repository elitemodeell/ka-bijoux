const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const sharp = require('sharp');

const backend = path.resolve(__dirname, '..');
const sourceDir = path.join(process.env.USERPROFILE, 'Downloads', 'lote 02');
const outputDir = path.join(backend, 'data', 'catalog-lot-002', 'images');
const selectionFile = path.join(backend, 'data', 'catalog-lot-002', 'image-selection.json');
const controlFile = path.join(backend, 'data', 'catalog-production-control.json');

const sourceBySequence = {
  '003': 'Capa de Silicone Verde Escuro para iPhone 11-1.png',
  '031': 'Capa Rosa Claro Premium para iPhone 12-7.png',
  '032': 'Capa Vermelha para iPhone 12-9.png',
  '033': 'Anúncio Elegante de Capa Mostarda para iPhone 12-11.png',
  '034': 'Capa de Silicone Lilás para iPhone 12-1.png',
  '046': 'Capa de Silicone Bege para iPhone 12 Pro-3.png',
  '047': 'Capa de Silicone Cinza Claro para iPhone 12 Pro-4.png',
  '048': 'Capa de Silicone Laranja iPhone 12 Pro-5.png',
  '049': 'Capa de Silicone Preta para iPhone 12 Pro-6.png',
  '050': 'Capa de Silicone Rosa Claro para iPhone 12 Pro-1.png',
  '052': 'Capa de Silicone Vermelha para iPhone 12 Pro-3.png',
  '053': 'Capa de Silicone Cinza Escuro-4.png',
  '054': 'Capa Verde Escura para iPhone 12 Pro-5.png',
  '055': 'Capa de Silicone Rosa para iPhone 12 Pro-6.png',
  '056': 'Capa de Silicone Branca para iPhone 12 Pro (1).png',
  '059': 'Capa de silicone colorida para iPhone 12 Mini.png',
  '060': 'Capa de silicone bordô para iPhone 12 Pro Max.png',
  '062': 'KA_L002_062_3104000004180_v02_REVISAO.png',
  '063': 'KA_L002_063_3104000004179_v02_REVISAO.png',
  '064': 'KA_L002_064_3104000004178_v02_REVISAO.png',
  '068': 'KA_L002_068_3104000003773_v02_REVISAO.png',
  '069': 'KA_L002_069_3104000003653_v02_REVISAO.png',
  '070': 'KA_L002_070_3104000003398_v02_REVISAO.png',
  '071': 'Película de Câmera para iPhone 14 Pro.png',
  '074': 'Película de Câmera para iPhone 13.png',
  '077': 'Película de Câmera iPhone 15.png',
  '083': 'Imagem do ChatGPT 30 de nov. de 2026, 18_28_43-4.png',
  '084': 'Imagem do ChatGPT 30 de nov. de 2026, 18_28_44-5.png',
  '085': 'Cabo Lightning de Pulso Roxo.png',
  '086': 'Cabo USB-C de pulso trançado.png',
  '087': 'Cabo 3 em 1 trançado зегь-3.png',
  '088': 'Cabo USB-C para Lightning em Loop-3.png',
  '090': 'KA_L002_090_3104000000167_v02_REVISAO.png',
  '091': 'Carregador Tipo C + USB Premium.png',
  '094': 'Fonte Tipo C Premium-5.png',
  '096': 'Suporte Ajustável para Celular e Microfone.png',
  '097': 'Tripé Flexível Preto com Smartphone Abstrato-4.png',
  '098': 'Suporte de Alumínio com Smartphone Rosa-5.png',
  '099': 'Suporte Veicular com Smartphone Roxo-6.png',
  '100': 'Suporte para Bicicleta e Moto.png',
};

const excluded = new Set(['001', '002', '028', '089']);

async function main() {
  const control = JSON.parse(await fs.readFile(controlFile, 'utf8'));
  const lot = control.items.filter((item) => item.batch === 'Lote 002');
  const bySequence = new Map(lot.map((item) => [item.sequence, item]));
  if (Object.keys(sourceBySequence).length !== 40) throw new Error('A seleção precisa conter exatamente 40 itens.');
  if (Object.keys(sourceBySequence).some((sequence) => excluded.has(sequence))) throw new Error('A seleção contém item explicitamente excluído.');
  await fs.mkdir(outputDir, { recursive: true });
  const items = [];

  for (const [sequence, fileName] of Object.entries(sourceBySequence)) {
    const item = bySequence.get(sequence);
    if (!item) throw new Error(`Item ${sequence} ausente do controle mestre.`);
    const originalFile = path.join(sourceDir, fileName);
    const originalBytes = await fs.readFile(originalFile);
    const metadata = await sharp(originalBytes).rotate().metadata();
    const scale = Math.min(1, 1200 / metadata.width, 1200 / metadata.height);
    const width = Math.round(metadata.width * scale);
    const height = Math.round(metadata.height * scale);
    const bytes = await sharp(originalBytes, { limitInputPixels: 25_000_000, failOn: 'error' })
      .rotate()
      .flatten({ background: '#ffffff' })
      .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
      .extend({
        left: Math.floor((1200 - width) / 2), right: Math.ceil((1200 - width) / 2),
        top: Math.floor((1200 - height) / 2), bottom: Math.ceil((1200 - height) / 2),
        background: '#ffffff',
      })
      .toColourspace('srgb')
      .webp({ quality: 86, effort: 5 })
      .toBuffer();
    const output = path.join(outputDir, `${item.sku}.webp`);
    await fs.writeFile(output, bytes);
    items.push({
      ...item,
      status: 'IMAGEM_PRODUZIDA_VALIDADA_LOCALMENTE',
      originalFile,
      originalSha256: crypto.createHash('sha256').update(originalBytes).digest('hex'),
      selectedFile: path.relative(backend, output).replaceAll('\\', '/'),
      selectedSha256: crypto.createHash('sha256').update(bytes).digest('hex'),
    });
  }

  const result = {
    schemaVersion: 1,
    batchId: 'Lote 002',
    generatedAt: new Date().toISOString(),
    originalsPreserved: true,
    selectedCount: items.length,
    explicitlyExcluded: [...excluded],
    commercialDataStatus: 'HISTORICO_REQUER_VALIDACAO_ATUAL_BLING',
    items,
  };
  await fs.writeFile(selectionFile, `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify({ selected: items.length, excluded: [...excluded] }));
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
