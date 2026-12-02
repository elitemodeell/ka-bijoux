/** Ordem editorial comum ao site, Android e iOS. Não depende da ordem do cache. */
export const HOME_PRODUCT_SECTION_IDS = ['especial-de-natal', 'novidades', 'mais-vendidos', 'achadinhos'] as const;
export function orderedHomeProductSections<T extends { id: string }>(sections: readonly T[]): T[] {
  return HOME_PRODUCT_SECTION_IDS.flatMap(id => {
    const section = sections.find(item => item.id === id);
    return section ? [section] : [];
  });
}
