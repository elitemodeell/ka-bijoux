import { OrderStatus, ShippingType } from "@prisma/client";

interface PushMessage {
  to: string;
  title: string;
  body: string;
  data?: Record<string, string>;
}

export function isExpoPushToken(value: unknown): value is string {
  return typeof value === "string" && value.length <= 150 &&
    /^(?:ExponentPushToken|ExpoPushToken)\[[A-Za-z0-9_-]+\]$/.test(value);
}

export async function sendPushNotification(msg: PushMessage): Promise<"unregistered" | "accepted" | "failed"> {
  if (!isExpoPushToken(msg.to)) return "unregistered";

  try {
    const accessToken = process.env.EXPO_PUSH_ACCESS_TOKEN?.trim();
    const response = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      signal: AbortSignal.timeout(4_000),
      body: JSON.stringify({
        to: msg.to,
        sound: "default",
        title: msg.title,
        body: msg.body,
        data: msg.data ?? {},
        channelId: "orders",
        priority: "high",
        ttl: 86_400,
      }),
    });
    if (!response.ok) {
      console.error("Expo push request failed", response.status);
      return "failed";
    }
    const result = await response.json() as { data?: { status?: string; details?: { error?: string } } };
    if (result.data?.status === "ok") return "accepted";
    if (result.data?.details?.error === "DeviceNotRegistered") return "unregistered";
    console.error("Expo rejected push", result.data?.details?.error ?? "UNKNOWN");
  } catch {
    console.error("Expo push could not be sent");
  }
  return "failed";
}

export function orderStatusMessage(
  status: OrderStatus,
  orderNumber: string,
  shippingType: ShippingType,
  trackingCode?: string
): { title: string; body: string } {
  const msgs: Partial<Record<OrderStatus, { title: string; body: string }>> = {
    [OrderStatus.PAGAMENTO_APROVADO]: {
      title: "Pagamento confirmado! ✅",
      body: `Pedido #${orderNumber} pago. Já estamos separando seus itens.`,
    },
    [OrderStatus.EM_SEPARACAO]: {
      title: "Pedido em separação 📦",
      body: `Pedido #${orderNumber} está sendo preparado.`,
    },
    [OrderStatus.PRONTO_PARA_RETIRADA]: {
      title: "Pronto para retirada! 🏪",
      body: `Pedido #${orderNumber} aguarda você na loja KA Bijoux em Itaúna.`,
    },
    [OrderStatus.SAIU_PARA_ENTREGA]: {
      title: shippingType === ShippingType.MOTOTAXI ? "Saiu para entrega! 🏍️" : "Saiu para entrega! 🚚",
      body: `Pedido #${orderNumber} está a caminho.`,
    },
    [OrderStatus.ENVIADO_CORREIOS]: {
      title: "Enviado pelos Correios! 📫",
      body: trackingCode
        ? `Pedido #${orderNumber} enviado. Rastreio: ${trackingCode}`
        : `Pedido #${orderNumber} foi enviado pelos Correios.`,
    },
    [OrderStatus.ENTREGUE]: {
      title: shippingType === ShippingType.RETIRADA ? "Pedido retirado na loja" : "Pedido entregue!",
      body: shippingType === ShippingType.RETIRADA
        ? `A retirada do pedido #${orderNumber} foi concluída.`
        : `Pedido #${orderNumber} foi entregue.`,
    },
    [OrderStatus.CANCELADO]: {
      title: "Pedido cancelado",
      body: `Pedido #${orderNumber} foi cancelado. Entre em contato se precisar de ajuda.`,
    },
  };

  return msgs[status] ?? { title: "Atualização do pedido", body: `Pedido #${orderNumber}: ${status}` };
}
