type DeliveryOrder = {
  shippingType: string;
  shippingEstimatedDays?: number | null;
  status: string;
  statusHistory?: Array<{ status: string }>;
};

export function getOrderProgress(order: DeliveryOrder) {
  const pickup = order.shippingType === "RETIRADA";
  const phases = [
    { label: "Pedido recebido", statuses: ["CRIADO", "PAGAMENTO_PENDENTE", "AGUARDANDO_PAGAMENTO"] },
    { label: "Pagamento confirmado", statuses: ["PAGAMENTO_APROVADO"] },
    { label: "Em preparação", statuses: ["EM_SEPARACAO"] },
    { label: "Pedido embalado", statuses: ["EMBALADO"] },
    ...(pickup ? [{ label: "Pronto para retirada", statuses: ["PRONTO_PARA_RETIRADA"] }] : [
      { label: order.shippingType === "CORREIOS" ? "Enviado pelos Correios" : "Pedido despachado", statuses: [order.shippingType === "CORREIOS" ? "ENVIADO_CORREIOS" : "DESPACHADO"] },
      { label: "Saiu para entrega", statuses: ["SAIU_PARA_ENTREGA"] },
    ]),
    { label: pickup ? "Retirado na loja" : "Entregue", statuses: ["ENTREGUE"] },
  ];
  const currentPhase = phases.findIndex(phase => phase.statuses.includes(order.status));
  if (currentPhase < 0) return [];
  return phases.map((phase, index) => ({
    ...phase,
    state: index === currentPhase ? "current" : index > currentPhase ? "pending"
      : index === 0 || !order.statusHistory || order.statusHistory.some(event => phase.statuses.includes(event.status)) ? "complete" : "unrecorded",
  }));
}

export function getOrderDeliveryEstimate(order: DeliveryOrder): string | null {
  if (order.shippingType === "RETIRADA") return null;
  const days = order.shippingEstimatedDays;
  if (days == null || !Number.isInteger(days) || days < 1) return null;
  return days === 1 ? "1 dia útil" : `${days} dias úteis`;
}
