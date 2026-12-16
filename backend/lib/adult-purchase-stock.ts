import { prisma } from "./prisma";
import { readAdultBlingStock } from "./adult-bling-stock";
import { CheckoutError } from "./checkout/domain";
import {stockProofs} from './adult-commercial';
import {adultInventoryBalance} from './adult-inventory-balance';

// Recheck the actual ERP immediately before an adult payment is generated or
// resumed. A missing/expired connection never falls back to the old JSON stock.
export async function verifyAdultInventoryBeforePayment(items: { productId: string; quantity: number; unitPrice: unknown }[]) {
  if (!items.length) return;
  const ids = [...new Set(items.map(item => item.productId))];
  const [products,previousProofs] = await Promise.all([prisma.product.findMany({ where: { id: { in: ids }, active: true }, select: { id: true, sku: true, blingId: true, stock: true, price: true, promotionalPrice: true } }),stockProofs(ids)]);
  if (products.length !== ids.length) throw new CheckoutError("Um item não está mais disponível.", 409, "CATALOG_ITEM_UNAVAILABLE");
  let proofs;
  try { proofs = await readAdultBlingStock(products); }
  catch { throw new CheckoutError("Não foi possível confirmar a disponibilidade agora. Tente novamente.", 503, "ADULT_STOCK_UNAVAILABLE"); }
  for (const p of products) {
    const proof = proofs.find(r => r.sku === p.sku && r.blingId === p.blingId);
    const selected = items.filter(item => item.productId === p.id), quantity = selected.reduce((sum, item) => sum + item.quantity, 0);
    const price = Number(p.price), promo = Number(p.promotionalPrice), unit = promo > 0 && promo < price ? promo : price;
    const previous=previousProofs.get(p.id),previousStock=previous?.source==='official-backend-Bling'&&previous.sku===p.sku&&previous.blingId===p.blingId&&Number.isSafeInteger(previous.stock)?previous.stock:undefined;
    const available=proof?Math.min(p.stock,adultInventoryBalance(p.stock,proof.stock,previousStock)):0;
    if (!proof?.active || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > available) throw new CheckoutError("Estoque insuficiente para este item.", 409, "INSUFFICIENT_STOCK");
    if (price !== proof.price || selected.some(item => Math.round(Number(item.unitPrice) * 100) !== Math.round(unit * 100))) throw new CheckoutError("O preço mudou. Atualize seu carrinho.", 409, "CATALOG_PRICE_CHANGED");
  }
}
