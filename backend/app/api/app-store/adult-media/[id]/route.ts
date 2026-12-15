import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { appStoreHandler, hasReviewedAppStoreAccess } from "@/lib/distribution-context";
import { adultDenied, privateResponse } from "@/lib/adult-access";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const GET = appStoreHandler(async (req: NextRequest, props: { params: Promise<{ id: string }> }) => {
  if (!hasReviewedAppStoreAccess()) return adultDenied();
  // This route never grants the administrator fallback of the web media route.
  const { prisma } = await import("@/lib/prisma");
  const { approvedAdultProduct } = await import("@/lib/adult-access");
  const { id } = await props.params;
  const media = await prisma.adultMedia.findUnique({ where: { id } });
  if (!media || !media.sourceRetiredAt || media.bucket !== "adult-products-private" || !await approvedAdultProduct(media.productId)) return adultDenied(404);
  try {
    const { data, error } = await supabaseAdmin.storage.from(media.bucket).download(media.objectPath);
    if (error || !data || data.size > 8 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(data.type)) return adultDenied(404);
    const bytes = Buffer.from(await data.arrayBuffer());
    if (bytes.length > 8 * 1024 * 1024) return adultDenied(404);
    const requested = Number(req.nextUrl.searchParams.get("w") ?? 512);
    const width = requested <= 256 ? 256 : requested <= 512 ? 512 : 768;
    const image = await sharp(bytes, { limitInputPixels: 25_000_000 }).rotate().resize(width, width, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    return privateResponse(new NextResponse(new Uint8Array(image), { headers: { "Content-Type": "image/webp", "X-Content-Type-Options": "nosniff" } }));
  } catch { return privateResponse(new NextResponse(null, { status: 503 })); }
});
