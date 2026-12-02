const INTERNAL = /(?:\bsku\b|\bbling\b|vinculad[oa]|cadastro comercial|sincronizad[oa]|informa[çc][õo]es comerciais|cadastro atual|identificador interno|c[oó]digo interno|310400\d{7}|\b16\d{9}\b)/i;
function containsInternalText(value) { return INTERNAL.test(String(value ?? '')); }
function requireReviewedCopy(sku) {
  const entries = require('../data/catalog-commercial-content.json');
  const entry = entries.find(p => p.sku === sku);
  if (!entry?.description || containsInternalText(entry.description)) throw new Error(`Descrição comercial revisada necessária para ${sku}`);
  return entry;
}
module.exports = { containsInternalText, requireReviewedCopy };
