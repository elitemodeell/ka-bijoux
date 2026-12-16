import { prisma } from "./prisma";
import { hashSecret } from "./adult-access";
import { approvedAdultGalleryUrls } from './adult-gallery-approval';

// Never return a source URL for a restricted product, including legacy/static fallbacks.
export async function privateAdultMedia<T>(value: T): Promise<T> {
  // Preserve the same Date/Decimal serialization as a JSON response before walking it.
  const serialized = JSON.parse(JSON.stringify(value)) as T;
  const fields = new Set(["url", "image", "imageFile", "imageUrl", "galleryImages", "images", "productImage", "selectedPhotoUrl", "mediaUrl", "coverImageUrl"]);
  const sources = new Map<string, string>();
  function collect(node: unknown, field = "") {
    if (typeof node === "string" && fields.has(field) && node && !node.startsWith("/api/adult/media/")) sources.set(node, field === "imageFile" && !node.startsWith("/") && !node.startsWith("https://") ? `/uploads/products/${node}` : node);
    else if (Array.isArray(node)) node.forEach(item => collect(item, field));
    else if (node && typeof node === "object") Object.entries(node).forEach(([key, val]) => collect(val, key));
  }
  collect(serialized);
  const urls = [...new Set(sources.values())];
  const media = urls.length ? await prisma.adultMedia.findMany({ where: { sourceHash: { in: urls.map(hashSecret) }, sourceRetiredAt: { not: null } }, select: { id: true, sourceHash: true } }) : [];
  const mapped = new Map(media.map(item => [item.sourceHash, `/api/adult/media/${item.id}`]));
  const ids = new Set<string>();
  function identify(node: unknown) {
    if (typeof node === 'string' && node.startsWith('/api/adult/media/')) ids.add(node.slice('/api/adult/media/'.length).split('~')[0]);
    else if (Array.isArray(node)) node.forEach(identify);
    else if (node && typeof node === 'object') Object.values(node).forEach(identify);
  }
  identify(serialized); mapped.forEach(identify);
  const approved = await approvedAdultGalleryUrls([...ids]);
  function replace(node: unknown, field = ''): unknown {
    if (typeof node === "string" && fields.has(field)) {
      const url = sources.has(node) ? mapped.get(hashSecret(sources.get(node)!)) ?? null : node;
      return url?.startsWith('/api/adult/media/') && !approved.has(url) ? null : url;
    }
    if (Array.isArray(node)) return node.map(item => replace(item, field)).filter(item => item !== null && !(item && typeof item === 'object' && 'url' in item && !item.url));
    if (node && typeof node === "object") return Object.fromEntries(Object.entries(node).map(([key, val]) => [key, replace(val, key)]));
    return node;
  }
  return replace(serialized) as T;
}
