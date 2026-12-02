export const NOTIFICATION_TYPES = ["ORDER_CREATED", "PAYMENT_CONFIRMED", "PAYMENT_REFUSED", "ORDER_CANCELLED", "AWAITING_PICKING", "CANCELLATION_REQUESTED", "RETURN_REQUESTED", "LOW_STOCK", "BLING_FAILED", "PAYMENT_FAILED"] as const;
export type AdminNotificationType = typeof NOTIFICATION_TYPES[number];
export const NOTIFICATION_LABELS: Record<AdminNotificationType, string> = {
  ORDER_CREATED: "Novo pedido — pagamento não confirmado", PAYMENT_CONFIRMED: "Nova venda confirmada!",
  PAYMENT_REFUSED: "Pagamento recusado", ORDER_CANCELLED: "Pedido cancelado", AWAITING_PICKING: "Pedido aguardando separação",
  CANCELLATION_REQUESTED: "Solicitação de cancelamento", RETURN_REQUESTED: "Solicitação de devolução",
  LOW_STOCK: "Estoque baixo", BLING_FAILED: "Falha na sincronização Bling", PAYMENT_FAILED: "Falha no pagamento",
};
export const DEFAULT_NOTIFICATION_TYPES = ["ORDER_CREATED", "PAYMENT_CONFIRMED", "AWAITING_PICKING"];
export type NotificationSummary = { orderNumber?: string; total?: string | number; quantity?: number; paymentStatus?: string; occurredAt?: string; label?: string };

export function notificationPermission(type: string) {
  if (type === "LOW_STOCK") return "inventory.view" as const;
  if (type === "BLING_FAILED") return "integrations.manage" as const;
  return "orders.view" as const;
}
