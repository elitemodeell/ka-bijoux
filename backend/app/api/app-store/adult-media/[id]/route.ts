import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { appStoreHandler, hasReviewedAppStoreAccess } from "@/lib/distribution-context";
import { adultDenied, privateResponse } from "@/lib/adult-access";
import { supabaseAdmin } from "@/lib/supabase";
import { findApprovedNativeMedia, privateThumbnail } from '@/lib/native-private-thumbnail';
import { approvedAdultPhoto } from '@/lib/adult-gallery-approval';

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const GET = appStoreHandler(async (req: NextRequest, props: { params: Promise<{ id: string }> }) => {
  if (!hasReviewedAppStoreAccess()) return adultDenied();
  // This route never grants the administrator fallback of the web media route.
  const { prisma } = await import("@/lib/prisma");
  const { approvedAdultProduct } = await import("@/lib/adult-access");
  const { id } = await props.params;
  const encoded = /^[A-Za-z0-9_-]+~[A-Za-z0-9_-]+~[a-f0-9]{64}$/.test(id);
  const media = encoded ? await findApprovedNativeMedia(id) : await prisma.adultMedia.findUnique({ where: { id } });
  if (!media || !media.sourceRetiredAt || media.bucket !== "adult-products-private" || !encoded && (!await approvedAdultProduct(media.productId) || !await approvedAdultPhoto(media.productId,media.id))) return adultDenied(404);
  try {
    const requested = Number(req.nextUrl.searchParams.get("w") ?? 512);
    const width = requested <= 256 ? 256 : requested <= 512 ? 512 : 768;
    const render = async () => {
    // Born-private campaign imports include verified smaller objects. These are
    // downloaded through the same authenticated owner/product gate, never URLs.
    if (encoded && width <= 512 && /\/gallery\/[a-f0-9]{64}\.webp$/.test(media.objectPath)) {
      const thumb = await supabaseAdmin.storage.from(media.bucket).download(media.objectPath.replace(/\.webp$/, `.thumb-${width}.webp`));
      if (!thumb.error && thumb.data?.type === 'image/webp' && thumb.data.size <= 512_000) return Buffer.from(await thumb.data.arrayBuffer());
    }
    const { data, error } = await supabaseAdmin.storage.from(media.bucket).download(media.objectPath);
    if (error || !data || data.size > 8 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(data.type)) throw Error('PRIVATE_SOURCE_UNAVAILABLE');
    const bytes = Buffer.from(await data.arrayBuffer());
    if (bytes.length > 8 * 1024 * 1024) throw Error('PRIVATE_SOURCE_UNAVAILABLE');
    return sharp(bytes, { limitInputPixels: 25_000_000 }).rotate().resize(width, width, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    };
    const image = encoded ? await privateThumbnail(`${media.id}:${media.objectPath}:${media.sourceHash}:${width}`, render) : await render();
    return privateResponse(new NextResponse(new Uint8Array(image), { headers: { "Content-Type": "image/webp", "X-Content-Type-Options": "nosniff" } }));
  } catch { return adultDenied(404); }
});
