import { OrderStatus, ShippingType } from "@prisma/client";

export function nextOrderLogisticsActions(status: OrderStatus, shipping: ShippingType) {
  const action = (status: OrderStatus, label: string) => ({ status, label });
  switch (status) {
    case OrderStatus.PAGAMENTO_APROVADO: return [action(OrderStatus.EM_SEPARACAO, "Iniciar separação")];
    case OrderStatus.EM_SEPARACAO: return [action(OrderStatus.EMBALADO, "Confirmar pedido embalado")];
    case OrderStatus.EMBALADO:
      return shipping === ShippingType.RETIRADA ? [action(OrderStatus.PRONTO_PARA_RETIRADA, "Pronto para retirada")]
        : shipping === ShippingType.CORREIOS ? [action(OrderStatus.ENVIADO_CORREIOS, "Confirmar despacho pelos Correios")]
        : [action(OrderStatus.DESPACHADO, "Confirmar despacho")];
    case OrderStatus.DESPACHADO:
      return shipping === ShippingType.MOTOTAXI ? [action(OrderStatus.SAIU_PARA_ENTREGA, "Saiu para entrega")] : [];
    case OrderStatus.ENVIADO_CORREIOS:
      return shipping === ShippingType.CORREIOS ? [action(OrderStatus.SAIU_PARA_ENTREGA, "Saiu para entrega"), action(OrderStatus.ENTREGUE, "Confirmar entrega realizada")] : [];
    case OrderStatus.SAIU_PARA_ENTREGA:
      return shipping !== ShippingType.RETIRADA ? [action(OrderStatus.ENTREGUE, "Confirmar entrega realizada")] : [];
    case OrderStatus.PRONTO_PARA_RETIRADA:
      return shipping === ShippingType.RETIRADA ? [action(OrderStatus.ENTREGUE, "Retirado pelo cliente")] : [];
    default: return [];
  }
}
