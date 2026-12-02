import type { Prisma } from '@prisma/client';
import lot004 from '@/data/catalog-lot-004/publication-record.json';
import initial from '@/data/catalog-lot-004/publication-record-initial-30.json';

export const CHRISTMAS_COLLECTION_HREF = '/produtos?q=natal';
export const CHRISTMAS_HOME_SIZE = 40;
export function christmasCatalogWhere(): Prisma.ProductWhereInput {
  return { OR: [
    { sku: { in: lot004.items.filter(p => p.christmas).map(p => p.sku) } },
    ...['natal', 'noel', 'pisca', 'guirlanda', 'floco de neve', '100 leds'].map(word => ({ name: { contains: word, mode: 'insensitive' as const } })),
  ] };
}
export function prioritizeInitialChristmas<T extends { sku?: string | null }>(products: T[]): T[] {
  const order = new Map(initial.items.map((p,i) => [p.sku, i]));
  return [...products].sort((a,b) => (order.get(a.sku ?? '') ?? 10000) - (order.get(b.sku ?? '') ?? 10000));
}
