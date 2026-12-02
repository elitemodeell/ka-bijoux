import { describe, expect, it } from 'vitest';
import { christmasCatalogWhere, CHRISTMAS_HOME_SIZE, CHRISTMAS_COLLECTION_HREF, prioritizeInitialChristmas } from '../lib/christmas-catalog';
import initial from '../data/catalog-lot-004/publication-record-initial-30.json';
import { HOME_SECTION_DEFINITIONS, getHomePresentation } from '../lib/home-content';

describe('coleção de Natal', () => {
  it('reserva trinta cards na primeira vitrine', () => {
    expect(CHRISTMAS_HOME_SIZE).toBe(40);
    expect(HOME_SECTION_DEFINITIONS[0].key).toBe('especialNatal');
    expect(HOME_SECTION_DEFINITIONS[0].route).toBe(CHRISTMAS_COLLECTION_HREF);
  });
  it('prioriza os 30 originais e permite completar com outros natalinos', () => {
    const first={sku:initial.items[0].sku},other={sku:'OUTRO-NATALINO'};
    expect(prioritizeInitialChristmas([other,first])).toEqual([first,other]);
    expect(JSON.stringify(christmasCatalogWhere())).toContain(initial.items[0].sku);
  });
  it('todos os banners natalinos abrem a coleção filtrada', () => {
    const presentation=getHomePresentation(new Date('2026-12-02T12:00:00Z'));
    for(const banner of presentation.banners) expect(banner.href).toBe(CHRISTMAS_COLLECTION_HREF);
    expect(presentation.campaign.href).toBe(CHRISTMAS_COLLECTION_HREF);
  });
});
