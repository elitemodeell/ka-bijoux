type DeliveryOrder = {
  shippingType: string;
  shippingEstimatedDays?: number | null;
  status: string;
};

const phaseByStatus: Partial<Record<string, number>> = {
  CRIADO: 0,
  PAGAMENTO_PENDENTE: 0,
  AGUARDANDO_PAGAMENTO: 0,
  PAGAMENTO_APROVADO: 1,
  EM_SEPARACAO: 2,
  PRONTO_PARA_RETIRADA: 3,
  SAIU_PARA_ENTREGA: 3,
  ENVIADO_CORREIOS: 3,
  ENTREGUE: 4,
};

export function getOrderProgress(order: DeliveryOrder) {
  const currentPhase = phaseByStatus[order.status];
  if (currentPhase === undefined) return [];

  const pickup = order.shippingType === "RETIRADA";
  const dispatchStatus = pickup ? "PRONTO_PARA_RETIRADA" :
    order.shippingType === "CORREIOS" ? "ENVIADO_CORREIOS" : "SAIU_PARA_ENTREGA";
  return [
    { label: "Pedido recebido", statuses: ["CRIADO", "PAGAMENTO_PENDENTE", "AGUARDANDO_PAGAMENTO"] },
    { label: "Pagamento confirmado", statuses: ["PAGAMENTO_APROVADO"] },
    { label: "Em preparação", statuses: ["EM_SEPARACAO"] },
    { label: pickup ? "Pronto para retirada" : order.shippingType === "CORREIOS" ? "Enviado pelos Correios" : "Saiu para entrega", statuses: [dispatchStatus] },
    { label: pickup ? "Retirado na loja" : "Entregue", statuses: ["ENTREGUE"] },
  ].map((phase, index) => ({
    ...phase,
    state: index === currentPhase ? "current" : index < currentPhase ? "complete" : "pending",
  }));
}

export function getOrderDeliveryEstimate(order: DeliveryOrder): string | null {
  const phase = phaseByStatus[order.status];
  if (phase === undefined || phase === 4 || order.shippingType === "RETIRADA") return null;
  const days = order.shippingEstimatedDays;
  if (days == null || !Number.isInteger(days) || days < 1) return null;
  return days === 1 ? "1 dia útil" : `${days} dias úteis`;
}
