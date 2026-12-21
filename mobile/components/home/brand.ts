// Artwork exported directly from backend/components/loja/QuickCategoryBar.tsx.
export const categoryArtwork = {
  sparkles: require('../../assets/home/sparkles.webp'),
  tag: require('../../assets/home/tag.webp'),
  new: require('../../assets/home/new.webp'),
  diamond: require('../../assets/home/diamond.webp'),
  phone: require('../../assets/home/phone.webp'),
  heart: require('../../assets/home/heart.webp'),
};

export const instagramUsername = 'kabijoux_';
export const instagramStoriesUrl = `https://www.instagram.com/stories/${instagramUsername}/`;
export const instagramProfile = `https://www.instagram.com/${instagramUsername}/?igsh=aGV2Z2dxb252NzF5`;

// Existing official highlight artwork, resized to the actual mobile display size.
export const storyArtwork: Record<string, number> = {
  novidades: require('../../assets/home/story-novidades.webp'),
  promocoes: require('../../assets/home/story-promocoes.webp'),
  lancamentos: require('../../assets/home/story-lancamentos.webp'),
  clientes: require('../../assets/home/story-clientes.webp'),
  ofertas: require('../../assets/home/story-ofertas.webp'),
};

// The generic Next optimizer is deliberately disabled. Static artwork already
// has mobile variants; never queue a known-failing optimizer request.
export function thumbnail(source: string | null, width: number): string | null {
  return source;
}
