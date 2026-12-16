export type CustomerOrder = {
  id: string;
  customerId?: string;
  orderNumber: string;
  status: string;
  total: number;
  shippingType: string;
  shippingEstimatedDays?: number | null;
  createdAt: string;
  items: Array<{ productName: string; quantity?: number; productImage?: string | null }>;
  payment?: { status: string } | null;
  statusHistory?: Array<{ status: string; createdAt?: string }>;
};

/** A missing/malformed API payload is a load failure, never an empty history. */
export function readCustomerOrders(value: unknown, customerId: string): CustomerOrder[] {
  if (!Array.isArray(value)) throw new Error("Resposta de pedidos inválida.");
  return value.map((order: CustomerOrder) => {
    if (!order || typeof order.id !== "string" || typeof order.orderNumber !== "string" ||
        typeof order.status !== "string" || !Array.isArray(order.items) ||
        !Number.isFinite(Number(order.total)) ||
        (order.customerId && order.customerId !== customerId)) {
      throw new Error("Não foi possível confirmar os pedidos desta conta.");
    }
    return { ...order, total: Number(order.total) };
  });
}

const ongoingStatuses = new Set([
  "CRIADO", "PAGAMENTO_PENDENTE", "AGUARDANDO_PAGAMENTO", "PAGAMENTO_APROVADO",
  "EM_SEPARACAO", "EMBALADO", "DESPACHADO", "PRONTO_PARA_RETIRADA",
  "SAIU_PARA_ENTREGA", "ENVIADO_CORREIOS", "REEMBOLSO_PENDENTE",
]);

export function ongoingCustomerOrders(orders: CustomerOrder[]) {
  return orders.filter(order => ongoingStatuses.has(order.status)).sort((a, b) =>
    Number(b.payment?.status === "PAGO") - Number(a.payment?.status === "PAGO") ||
    Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export function customerOrderStatusLabel(order: Pick<CustomerOrder, "status" | "shippingType">) {
  const labels: Record<string, string> = {
    CRIADO: "Pedido recebido", PAGAMENTO_PENDENTE: "Preparando pagamento",
    AGUARDANDO_PAGAMENTO: "Aguardando pagamento", PAGAMENTO_APROVADO: "Pagamento aprovado",
    EM_SEPARACAO: "Em preparação", EMBALADO: "Pedido embalado", DESPACHADO: "Pedido despachado",
    PRONTO_PARA_RETIRADA: "Pronto para retirada", SAIU_PARA_ENTREGA: "Saiu para entrega",
    ENVIADO_CORREIOS: "Enviado pelos Correios", ENTREGUE: order.shippingType === "RETIRADA" ? "Retirado na loja" : "Entregue",
    REEMBOLSO_PENDENTE: "Reembolso em andamento",
  };
  return labels[order.status] ?? "Acompanhe seu pedido";
}
