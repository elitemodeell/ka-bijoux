import { OrderStatus, ShippingType } from "@prisma/client";

interface PushMessage {
  to: string;
  title: string;
  body: string;
  data?: Record<string, string>;
}

export type PushTicketResult =
  | { status: "accepted"; ticketId: string }
  | { status: "unregistered" | "failed" | "unknown" | "retry"; error: string };

export function isExpoPushToken(value: unknown): value is string {
  return typeof value === "string" && value.length <= 150 &&
    /^(?:ExponentPushToken|ExpoPushToken)\[[A-Za-z0-9_-]+\]$/.test(value);
}

export async function sendPushNotification(msg: PushMessage): Promise<"unregistered" | "accepted" | "failed"> {
  const result = await sendPushNotificationTicket(msg);
  return result.status === "accepted" || result.status === "unregistered" ? result.status : "failed";
}

export async function sendPushNotificationTicket(msg: PushMessage): Promise<PushTicketResult> {
  if (!isExpoPushToken(msg.to)) return { status: "unregistered", error: "invalid_token" };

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
      return { status: response.status === 429 ? "retry" : response.status >= 500 ? "unknown" : "failed", error: `http_${response.status}` };
    }
    const result = await response.json() as { data?: { id?: string; status?: string; details?: { error?: string } } };
    if (result.data?.status === "ok" && result.data.id) return { status: "accepted", ticketId: result.data.id };
    const error = result.data?.details?.error;
    if (error === "DeviceNotRegistered") return { status: "unregistered", error };
    if (error === "MessageRateExceeded") return { status: "retry", error };
    return { status: result.data?.status === "error" ? "failed" : "unknown", error: error && /^[A-Za-z]+$/.test(error) ? error : "invalid_ticket" };
  } catch {
    console.error("Expo push could not be sent");
    // A timeout may have happened after Expo accepted the message. Automatic
    // resend would risk duplicates: preserve the ambiguity for diagnosis.
    return { status: "unknown", error: "transport_unknown" };
  }
}

export async function getPushReceipts(ticketIds: string[]) {
  const accessToken = process.env.EXPO_PUSH_ACCESS_TOKEN?.trim();
  const response = await fetch("https://exp.host/--/api/v2/push/getReceipts", {
    method: "POST", headers: { "Content-Type": "application/json", ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) },
    body: JSON.stringify({ ids: ticketIds }), signal: AbortSignal.timeout(4_000),
  });
  if (!response.ok) throw new Error("receipt_request_failed");
  const result = await response.json() as { data?: Record<string, { status?: string; details?: { error?: string } }> };
  return result.data ?? {};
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
      body: `Pedido #${orderNumber} pago. Em breve iniciaremos a preparação.`,
    },
    [OrderStatus.EMBALADO]: {
      title: "Seu pedido está prontinho!",
      body: shippingType === ShippingType.RETIRADA ? "Seu pedido foi embalado. Aguarde a confirmação para retirar." : "Seu pedido está prontinho para envio!",
    },
    [OrderStatus.DESPACHADO]: {
      title: "Boa notícia! Seu pedido está a caminho.",
      body: `Pedido #${orderNumber} entregue ao responsável pelo transporte.`,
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
