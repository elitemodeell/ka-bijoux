import { safeNativeProductMedia } from './product-media-policy';
import type { MobileHomePayload } from '@/types/home';
export const PUBLIC_HOME_CACHE_KEY = 'ka-public-home-v5';
const MAX_AGE = 6 * 60 * 60_000;
// Public display data only. Checkout/detail always recheck current price/stock.
// Never persist proof, user data, private proxies or an age-authorized catalogue.
export function validPublicHome(value: unknown, now = Date.now()): value is MobileHomePayload {
  const p = value as MobileHomePayload | undefined;
  if (!p || p.schemaVersion !== 2 || !Array.isArray(p.sections) || !Array.isArray(p.categories) || !Array.isArray(p.banners) || !Array.isArray(p.stories) || !p.finalCta) return false;
  const time = Date.parse(p.generatedAt);
  if (!Number.isFinite(time) || time > now + 60_000 || now - time > MAX_AGE) return false;
  const safe = (url: unknown) => typeof url === 'string' && safeNativeProductMedia(url) && !url.includes('/adult-media/') && !url.includes('/api/adult/');
  return p.categories.every(c => c.slug !== 'sex-shop' && !c.slug.startsWith('sex-shop-')) && p.sections.every(s => Array.isArray(s.products) && s.products.every(product =>
    Array.isArray(product.images) && product.images.every(i => safe(i.url)) && (product.variations ?? []).every(v => !v.imageUrl || safe(v.imageUrl))));
}
