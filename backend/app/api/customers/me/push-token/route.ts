import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/auth";
import { apiSuccess, apiError } from "@/lib/utils";
import { isExpoPushToken } from "@/lib/notifications";

export async function POST(req: NextRequest) {
  try {
    const customer = await requireCustomer(req);
    const body = await req.json().catch(() => null);
    if (!isExpoPushToken(body?.token)) return apiError("Token inválido.", 400);
    const token = body.token;

    await prisma.customerPushDevice.upsert({
      where: { token },
      create: { token, customerId: customer.id },
      update: { customerId: customer.id },
    });
    return apiSuccess({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === "Não autorizado") return apiError("Não autorizado.", 401);
    return apiError("Erro ao salvar token.", 500);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const customer = await requireCustomer(req);
    const body = await req.json().catch(() => null);
    if (!isExpoPushToken(body?.token)) return apiError("Token inválido.", 400);

    await prisma.customerPushDevice.deleteMany({
      where: { token: body.token, customerId: customer.id },
    });
    return apiSuccess({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === "Não autorizado") return apiError("Não autorizado.", 401);
    return apiError("Erro ao remover token.", 500);
  }
}
