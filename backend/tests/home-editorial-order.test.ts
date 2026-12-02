import { describe, expect, it } from 'vitest';
import { HOME_PRODUCT_SECTION_IDS, orderedHomeProductSections } from '../../shared/src/home-section-order';
import { CHRISTMAS_HOME_SIZE } from '../lib/christmas-catalog';

describe('Home entregue ao cliente', () => {
  it('corrige a ordem antiga e não deixa vitrines extras após Achados', () => {
    const old = ['achadinhos','ofertas-relampago','especial-de-natal','para-presentear','novidades','mais-vendidos','beleza-autocuidado'].map(id=>({id}));
    expect(orderedHomeProductSections(old).map(x=>x.id)).toEqual([...HOME_PRODUCT_SECTION_IDS]);
    expect(HOME_PRODUCT_SECTION_IDS).toEqual(['especial-de-natal','novidades','mais-vendidos','achadinhos']);
  });
  it('não duplica vitrines e preserva o conteúdo recebido', () => {
    const section={id:'especial-de-natal',products:Array.from({length:40},(_,i)=>({id:String(i)}))};
    const result=orderedHomeProductSections([section,section]);
    expect(result).toEqual([section]);
    expect(result[0].products).toHaveLength(CHRISTMAS_HOME_SIZE);
    expect(CHRISTMAS_HOME_SIZE).toBe(40);
  });
});
