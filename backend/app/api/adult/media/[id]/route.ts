import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { adultDenied, canReadAdult, privateResponse, approvedAdultProduct } from "@/lib/adult-access";
import { supabaseAdmin } from "@/lib/supabase";
import { requireAdminPermission } from "@/lib/auth";
import { approvedAdultPhoto } from '@/lib/adult-gallery-approval';

export const dynamic = "force-dynamic";
export async function GET(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  let admin = false;
  if (!await canReadAdult(req)) {
    try { await requireAdminPermission(req, "products.manage"); admin = true; }
    catch { return adultDenied(); }
  }
  try {
    const { id } = await props.params;
    const media = await prisma.adultMedia.findUnique({ where: { id } });
    if (!media || (!admin && !media.sourceRetiredAt) || media.bucket !== "adult-products-private") return privateResponse(new NextResponse(null, { status: 404 }));
    if (!admin && (!await approvedAdultProduct(media.productId) || !await approvedAdultPhoto(media.productId, media.id))) return adultDenied();
    const { data, error } = await supabaseAdmin.storage.from(media.bucket).download(media.objectPath);
    if (error || !data || !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(data.type)) return privateResponse(new NextResponse(null, { status: 404 }));
    const response = privateResponse(new NextResponse(await data.arrayBuffer(), { headers: { "Content-Type": data.type, "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "same-origin" } }));
    return response;
  } catch { return privateResponse(new NextResponse(null, { status: 503 })); }
}
