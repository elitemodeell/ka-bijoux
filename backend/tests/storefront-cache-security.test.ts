import { beforeEach, describe, expect, it, vi } from 'vitest';
import { validPublicHome } from '../../mobile/lib/public-home-cache';
import { clearPrivateCatalog, privateCatalogKey, readPrivateCatalog, registerPrivateImagePurge, storePrivateCatalog } from '../../mobile/lib/private-catalog-cache';
const home = () => ({ schemaVersion: 2, generatedAt: new Date().toISOString(), categories: [{ slug: 'bijuterias' }], sections: [{ products: [{ images: [{ url: '/images/brand/ka.png' }], variations: [] }] }], banners: [], stories: [], finalCta: {} });
beforeEach(() => { vi.useRealTimers(); clearPrivateCatalog(); });
describe('public cached display and isolated private memory', () => {
  it('accepts only fresh public presentation', () => {
    expect(validPublicHome(home())).toBe(true);
    expect(validPublicHome({ ...home(), generatedAt: new Date(Date.now() - 7 * 3600000).toISOString() })).toBe(false);
    expect(validPublicHome({ ...home(), categories: [{ slug: 'sex-shop' }] })).toBe(false);
  });
  it.each(['/api/app-store/adult-media/private', '/api/adult/media/private', 'https://sxohqngzypmxtmuulfoa.supabase.co/storage/v1/object/public/adult-products-private/a.png'])('rejects private photo %s from persistence', url => {
    const p = home(); p.sections[0].products[0].images[0].url = url; expect(validPublicHome(p)).toBe(false);
  });
  it('does not transfer private data between accounts or refreshed sessions', () => {
    let key = privateCatalogKey('a', 'token-a', 'page=1'); storePrivateCatalog(key, { products: ['private-a'] }); expect(readPrivateCatalog(key)).not.toBeNull();
    key = privateCatalogKey('b', 'token-b', 'page=1'); expect(readPrivateCatalog(key)).toBeNull();
    storePrivateCatalog(key, { products: ['private-b'] }); key = privateCatalogKey('b', 'rotated-token', 'page=1'); expect(readPrivateCatalog(key)).toBeNull();
  });
  it('expires private records and purges images on revocation/logout', () => {
    vi.useFakeTimers(); const purge = vi.fn(); registerPrivateImagePurge(purge);
    const key = privateCatalogKey('a', 'session', 'page=1'); storePrivateCatalog(key, { products: ['private'] });
    vi.advanceTimersByTime(30001); expect(readPrivateCatalog(key)).toBeNull();
    storePrivateCatalog(key, {}); clearPrivateCatalog(); expect(readPrivateCatalog(key)).toBeNull(); expect(purge).toHaveBeenCalled(); vi.useRealTimers();
  });
});
