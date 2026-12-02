import { createHmac } from "crypto";
import { prisma } from "@/lib/prisma";

function customerLikeId(customerId: string) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("Chave de proteção de curtidas não configurada.");
  return createHmac("sha256", secret).update(`ka-store-like:customer:${customerId}`).digest("hex");
}

export async function storeLikeState(customerId: string | null) {
  const key = customerId ? customerLikeId(customerId) : null;
  const [count, liked] = await Promise.all([
    prisma.storeLike.count(),
    key ? prisma.storeLike.findUnique({ where: { id: key }, select: { id: true } }) : null,
  ]);
  return { count, liked: Boolean(liked) };
}

export async function setStoreLike(customerId: string, liked: boolean) {
  const key = customerLikeId(customerId);

  if (liked) {
    await prisma.storeLike.upsert({
      where: { id: key },
      create: { id: key, customerId },
      update: { customerId },
    });
  } else {
    await prisma.storeLike.deleteMany({ where: { id: key } });
  }

  const [count, current] = await Promise.all([
    prisma.storeLike.count(),
    prisma.storeLike.findUnique({ where: { id: key }, select: { id: true } }),
  ]);
  return { count, liked: Boolean(current) };
}
