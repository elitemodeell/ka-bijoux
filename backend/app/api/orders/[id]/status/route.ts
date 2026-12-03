import { NextRequest } from "next/server";
import { z } from "zod";
import {
  ContentClassification,
  DistributionChannel,
  NotificationType,
  OrderStatus,
  PaymentStatus,
  PlayStoreStatus,
  PolicyReviewStatus,
  ShippingType,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminPermission } from "@/lib/auth";
import { writeAdminAudit } from "@/lib/admin-audit";
import { projectAdminOrder } from "@/lib/admin-order-projection";
import { apiSuccess, apiError } from "@/lib/utils";
import { sendPushNotification, orderStatusMessage } from "@/lib/notifications";
import { nextOrderLogisticsActions } from "@/lib/order-logistics";
import { customerOrderPushEnabled } from "@/lib/customer-order-push-worker";
import { scheduleCustomerOrderPushDispatch } from "@/lib/customer-order-push-dispatch";

export const maxDuration = 60;

const logisticsStatuses = [
  OrderStatus.EM_SEPARACAO,
  OrderStatus.EMBALADO,
  OrderStatus.DESPACHADO,
  OrderStatus.PRONTO_PARA_RETIRADA,
  OrderStatus.SAIU_PARA_ENTREGA,
  OrderStatus.ENVIADO_CORREIOS,
  OrderStatus.ENTREGUE,
] as const;

const orderNotificationTypes = {
  [OrderStatus.EM_SEPARACAO]: NotificationType.EM_SEPARACAO,
  [OrderStatus.EMBALADO]: NotificationType.SISTEMA,
  [OrderStatus.DESPACHADO]: NotificationType.SISTEMA,
  [OrderStatus.PRONTO_PARA_RETIRADA]: NotificationType.PRONTO_RETIRADA,
  [OrderStatus.SAIU_PARA_ENTREGA]: NotificationType.SAIU_ENTREGA,
  [OrderStatus.ENVIADO_CORREIOS]: NotificationType.SISTEMA,
  [OrderStatus.ENTREGUE]: NotificationType.ENTREGUE,
};

const schema = z
  .object({
    status: z.enum(logisticsStatuses),
    note: z.string().trim().max(500).optional(),
    trackingCode: z.string().trim().max(100).optional(),
  })
  .strict();

// PATCH /api/orders/:id/status — somente etapas logísticas.
// Estados financeiros são controlados exclusivamente pelo Asaas/webhook.
export async function PATCH(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const actor = await requireAdminPermission(req, "orders.update_status");
    const { status, note, trackingCode } = schema.parse(await req.json());

    const order = await prisma.order.findUnique({
      where: { id: params.id },
      include: { payment: true },
    });
    if (!order) return apiError("Pedido não encontrado.", 404);
    if (order.payment?.status !== PaymentStatus.PAGO) {
      return apiError(
        "O pedido só pode avançar na logística após confirmação financeira pelo Asaas.",
        409
      );
    }
    if (order.status !== status && !nextOrderLogisticsActions(order.status, order.shippingType).some(action => action.status === status)) {
      return apiError("Transição de status não permitida.", 409);
    }
    const dispatchShipping = {
      [OrderStatus.PRONTO_PARA_RETIRADA]: ShippingType.RETIRADA,
      [OrderStatus.DESPACHADO]: ShippingType.MOTOTAXI,
      [OrderStatus.ENVIADO_CORREIOS]: ShippingType.CORREIOS,
    };
    if (status in dispatchShipping &&
        dispatchShipping[status as keyof typeof dispatchShipping] !== order.shippingType) {
      return apiError("A etapa deve corresponder à forma de entrega escolhida na compra.", 409);
    }
    if (
      status === OrderStatus.ENVIADO_CORREIOS &&
      order.status !== status && (!trackingCode || trackingCode.length < 3)
    ) {
      return apiError("Informe o código de rastreio dos Correios.", 422);
    }

    if (order.status === status) {
      const unchanged = await prisma.order.findUnique({
        where: { id: order.id },
        include: {
          items: true,
          payment: true,
          statusHistory: { orderBy: { createdAt: "desc" } },
          customer: { select: { id: true, name: true, email: true } },
        },
      });
      return apiSuccess(unchanged ? projectAdminOrder(unchanged, actor) : null);
    }

    const message = orderStatusMessage(status, order.orderNumber, order.shippingType, trackingCode);
    const notificationData = { orderId: order.id, orderNumber: order.orderNumber };
    const durablePush = await customerOrderPushEnabled();

    const updated = await prisma.$transaction(async (tx) => {
      const changed = await tx.order.updateMany({
        where: { id: order.id, status: order.status },
        data: {
          status,
          ...(status === OrderStatus.ENVIADO_CORREIOS
            ? { shippingTrackingCode: trackingCode }
            : {}),
        },
      });
      if (changed.count !== 1) return null;

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          status,
          note: note || statusNote(status, order.shippingType),
        },
      });

      if (!durablePush) await tx.notification.create({
        data: {
          customerId: order.customerId,
          type: orderNotificationTypes[status],
          ...message,
          data: notificationData,
          distributionChannels: [DistributionChannel.WEB_FULL, DistributionChannel.GOOGLE_PLAY],
          playStoreStatus: PlayStoreStatus.PLAY_ALLOWED,
          contentClassification: ContentClassification.GENERAL,
          policyReviewStatus: PolicyReviewStatus.APPROVED,
        },
      });

      return tx.order.findUnique({
        where: { id: order.id },
        include: {
          items: true,
          payment: true,
          statusHistory: { orderBy: { createdAt: "desc" } },
          customer: { select: { id: true, name: true, email: true } },
        },
      });
    });

    if (!updated) {
      return apiError("O pedido foi atualizado simultaneamente. Recarregue e tente novamente.", 409);
    }

    if (durablePush) scheduleCustomerOrderPushDispatch();
    else try {
      const devices = await prisma.customerPushDevice.findMany({
        where: { customerId: order.customerId },
        select: { token: true },
      });
      await Promise.all(devices.map(async ({ token }) => {
        const result = await sendPushNotification({
          to: token,
          title: message.title,
          body: "Abra a KA Bijoux para ver a atualização.",
          data: { orderId: order.id, customerId: order.customerId },
        });
        if (result === "unregistered") {
          await prisma.customerPushDevice.deleteMany({ where: { token, customerId: order.customerId } });
        }
      }));
    } catch {
      console.error("Não foi possível enviar o push de atualização do pedido.");
    }

    await writeAdminAudit(req, actor, "order.status_updated", "order", order.id, { from: order.status, to: status });

    return apiSuccess(projectAdminOrder(updated, actor));
  } catch (error) {
    if (error instanceof z.ZodError) return apiError(error.issues[0].message, 422);
    if (error instanceof Error && error.message === "Acesso proibido") return apiError("Acesso proibido.", 403);
    if (error instanceof Error && ["Não autorizado", "Acesso não autorizado", "Sessão revogada"].includes(error.message)) {
      return apiError("Não autorizado.", 401);
    }
    console.error("Erro ao atualizar etapa logística.");
    return apiError("Erro ao atualizar status.", 500);
  }
}

function statusNote(status: OrderStatus, shippingType: ShippingType): string {
  const notes: Partial<Record<OrderStatus, string>> = {
    [OrderStatus.EM_SEPARACAO]: "Pedido em separação no estoque",
    [OrderStatus.EMBALADO]: "Pedido embalado pela equipe",
    [OrderStatus.DESPACHADO]: "Pedido entregue ao responsável pelo transporte",
    [OrderStatus.PRONTO_PARA_RETIRADA]: "Pedido pronto para retirada na loja",
    [OrderStatus.SAIU_PARA_ENTREGA]:
      shippingType === ShippingType.MOTOTAXI
        ? "Pedido saiu para entrega por mototáxi em Itaúna"
        : "Pedido saiu para entrega",
    [OrderStatus.ENVIADO_CORREIOS]: "Pedido enviado pelos Correios",
    [OrderStatus.ENTREGUE]: "Pedido entregue ao cliente",
  };
  return notes[status] ?? "";
}
