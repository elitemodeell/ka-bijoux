import { goBackOr } from "@/lib/navigation";
import { useCallback, useRef, useState } from "react";
import { getOrderDeliveryEstimate, getOrderProgress } from "@/lib/order-progress";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert, AppState, Linking, RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Colors, FontSizes, Spacing, BorderRadius, Shadows } from "@/constants/theme";
import { ordersApi } from "@/services/api";
import { useAuthStore } from "@/stores/authStore";
import { ResilientProductImage } from "@/components/product/ResilientProductImage";
import { OrderPushActivation } from "@/components/orders/OrderPushActivation";

type OrderDetail = {
  id: string;
  orderNumber: string;
  status: string;
  subtotal: number;
  shippingPrice: number;
  discount: number;
  total: number;
  shippingType: string;
  shippingTrackingCode?: string;
  shippingEstimatedDays?: number | null;
  shippingServiceName?: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    productId: string;
    productName: string;
    productImage?: string | null;
    variationName?: string;
    sku?: string | null;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    product: { images: Array<{ url: string }> };
  }>;
  payment?: {
    method: string;
    status: string;
    pixCode?: string;
    pixExpiration?: string;
    checkoutUrl?: string;
    checkoutExpiration?: string;
    boletoUrl?: string;
    boletoDigitableLine?: string;
    boletoExpiration?: string;
    installmentCount?: number;
    installmentValue?: number;
    paidAt?: string;
  };
  address?: {
    street: string; number: string; complement?: string;
    neighborhood: string; city: string; state: string; zipCode: string;
  };
  statusHistory: Array<{
    id: string; status: string; note?: string; createdAt: string;
  }>;
};

const statusConfig: Record<string, { label: string; color: string; bg: string; icon: keyof typeof Ionicons.glyphMap }> = {
  CRIADO:               { label: "Criado",                  color: Colors.textMuted,   bg: Colors.surfaceAlt,   icon: "receipt-outline" },
  AGUARDANDO_PAGAMENTO: { label: "Aguardando Pagamento",    color: Colors.warning,     bg: Colors.warningLight, icon: "time-outline" },
  PAGAMENTO_PENDENTE:   { label: "Gerando cobrança Pix",    color: Colors.warning,     bg: Colors.warningLight, icon: "time-outline" },
  PAGAMENTO_EXPIRADO:   { label: "Pagamento expirado",      color: Colors.error,       bg: Colors.errorLight,   icon: "close-circle-outline" },
  FALHA_NO_PAGAMENTO:   { label: "Falha no pagamento",      color: Colors.error,       bg: Colors.errorLight,   icon: "alert-circle-outline" },
  REEMBOLSO_PENDENTE:   { label: "Reembolso pendente",      color: Colors.warning,     bg: Colors.warningLight, icon: "refresh-outline" },
  REEMBOLSADO:          { label: "Reembolsado",             color: Colors.info,        bg: Colors.infoLight,    icon: "return-down-back-outline" },
  PAGAMENTO_APROVADO:   { label: "Pagamento Aprovado",      color: Colors.success,     bg: Colors.successLight, icon: "checkmark-circle-outline" },
  EM_SEPARACAO:         { label: "Em Separação",            color: Colors.info,        bg: Colors.infoLight,    icon: "cube-outline" },
  EMBALADO:             { label: "Pedido embalado",          color: Colors.primary,     bg: Colors.pinkSoft,     icon: "cube-outline" },
  DESPACHADO:           { label: "Pedido despachado",        color: Colors.info,        bg: Colors.infoLight,    icon: "car-outline" },
  PRONTO_PARA_RETIRADA: { label: "Pronto para Retirada",   color: Colors.primary,     bg: Colors.pinkSoft,     icon: "storefront-outline" },
  SAIU_PARA_ENTREGA:    { label: "Saiu para Entrega",       color: Colors.primaryDark, bg: Colors.pinkSoft,     icon: "bicycle-outline" },
  ENVIADO_CORREIOS:     { label: "Enviado pelos Correios",  color: Colors.info,        bg: Colors.infoLight,    icon: "mail-outline" },
  ENTREGUE:             { label: "Entregue",                color: Colors.success,     bg: Colors.successLight, icon: "checkmark-done-outline" },
  CANCELADO:            { label: "Cancelado",               color: Colors.error,       bg: Colors.errorLight,   icon: "close-circle-outline" },
};

const shippingLabel: Record<string, string> = {
  RETIRADA: "Retirada na Loja",
  MOTOTAXI: "Mototáxi — Itaúna",
  CORREIOS: "Correios",
};

const paymentMethodLabel: Record<string, string> = {
  PIX: "Pix", CARTAO_CREDITO: "Cartão de Crédito", BOLETO: "Boleto",
};

const paymentStatusConfig: Record<string, { label: string; color: string }> = {
  AGUARDANDO:       { label: "Aguardando pagamento", color: Colors.warning },
  EM_ANALISE:       { label: "Em análise",           color: Colors.warning },
  EXPIRADO:         { label: "Expirado",             color: Colors.error },
  FALHA:            { label: "Falha",                color: Colors.error },
  ESTORNO_PENDENTE: { label: "Estorno pendente",     color: Colors.warning },
  PAGO:             { label: "Pago",                 color: Colors.success },
  RECUSADO:    { label: "Recusado",              color: Colors.error },
  CANCELADO:   { label: "Cancelado",             color: Colors.error },
  REEMBOLSADO: { label: "Reembolsado",           color: Colors.info },
};

const fmt = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

export default function PedidoDetalheScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router  = useRouter();
  const customerId = useAuthStore((state) => state.customer?.id);
  const [order, setOrder]   = useState<OrderDetail | null>(null);
  const [loadedId, setLoadedId] = useState<string>();
  const [error, setError]   = useState("");

  const [refreshing, setRefreshing] = useState(false);
  const refreshOrder = useRef<(manual?: boolean) => void>(() => {});

  useFocusEffect(useCallback(() => {
    if (!id || !customerId) return;

    let active = true;
    let inFlight = false;
    let hasLoaded = false;
    let unavailable = false;

    const load = async (manual = false) => {
      if (inFlight) return;
      inFlight = true;
      if (manual) setRefreshing(true);

      try {
        const response = await ordersApi.getById(id);
        if (!active) return;
        hasLoaded = true;
        setOrder(response.data.data);
        setError("");
      } catch (requestError) {
        if (!active) return;
        const status = (requestError as { response?: { status?: number } }).response?.status;
        if (status === 401 || status === 403 || status === 404) {
          unavailable = true;
          setOrder(null);
          setError("Pedido indisponível.");
        } else if (!hasLoaded) {
          setError("Não foi possível carregar o pedido.");
        } else if (manual) {
          Alert.alert("Falha na atualização", "Confira sua conexão e tente novamente.");
        }
      } finally {
        inFlight = false;
        if (active) {
          setLoadedId(`${customerId}:${id}`);
          setRefreshing(false);
        }
      }
    };

    refreshOrder.current = (manual) => void load(manual);
    setRefreshing(false);
    void load();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active" && !unavailable) void load();
    });
    const timer = setInterval(() => {
      if (AppState.currentState === "active" && !unavailable) void load();
    }, 30_000);

    return () => {
      active = false;
      clearInterval(timer);
      subscription.remove();
      refreshOrder.current = () => {};
    };
  }, [id, customerId]));

  if (customerId && id && loadedId !== `${customerId}:${id}`) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  if (!customerId || error || !order || order.id !== id) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => goBackOr(router, "/pedidos")} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.title}>Pedido</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.center}>
          <Text style={styles.errorText}>{error || "Pedido não encontrado."}</Text>
          <TouchableOpacity onPress={() => goBackOr(router, "/pedidos")} style={{ marginTop: 16 }}>
            <Text style={{ color: Colors.primary, fontWeight: "600" }}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const status  = statusConfig[order.status] ?? { label: order.status, color: Colors.textMuted, bg: Colors.surfaceAlt, icon: "help-outline" as const };
  const progress = getOrderProgress(order);
  const estimate = getOrderDeliveryEstimate(order);
  const statusHistory = order.statusHistory ?? [];
  const earliestEvents = [...statusHistory].reverse();
  const trackingCode = order.shippingTrackingCode?.trim();
  const payment = order.payment;
  const pixExpired =
    payment?.status === "EXPIRADO" ||
    order.status === "PAGAMENTO_EXPIRADO" ||
    Boolean(
      payment?.pixExpiration &&
        new Date(payment.pixExpiration).getTime() <= Date.now()
    );
  const pixPayable =
    payment?.method === "PIX" &&
    payment.status === "AGUARDANDO" &&
    Boolean(payment.pixCode) &&
    !pixExpired;
  const pixUnderReview =
    payment?.method === "PIX" && payment.status === "EM_ANALISE";

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => goBackOr(router, "/pedidos")} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title} numberOfLines={1}>{order.orderNumber}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => refreshOrder.current(true)} tintColor={Colors.primary} />}
      >

        {/* Banner de status */}
        <View style={[styles.statusBanner, { backgroundColor: status.bg }]}>
          <Ionicons name={status.icon} size={28} color={status.color} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.statusLabel, { color: status.color }]}>{status.label}</Text>
            <Text style={styles.statusDate}>
              Pedido em {new Date(order.createdAt).toLocaleDateString("pt-BR", {
                day: "2-digit", month: "long", year: "numeric",
              })}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.cardTitle}>Acompanhe seu pedido</Text>
          <Text style={styles.deliveryMethod}>
            {order.shippingServiceName || shippingLabel[order.shippingType] || "Entrega"}
          </Text>
          {estimate && <Text style={styles.deliveryEstimate}>Prazo informado na compra de {estimate}</Text>}
          <OrderPushActivation customerId={customerId} />
          {progress.map((phase, index) => {
            const event = earliestEvents.find((entry) => phase.statuses.includes(entry.status));
            const color = phase.state === "pending" || phase.state === "unrecorded" ? Colors.textSecondary : Colors.primaryDark;
            const icon = phase.state === "complete" ? "checkmark-circle" : phase.state === "current" ? "radio-button-on" : "ellipse-outline";
            return (
              <View key={phase.label} style={styles.progressRow}>
                <View style={styles.progressRail}>
                  <Ionicons name={icon} size={20} color={color} />
                  {index < progress.length - 1 && <View style={styles.progressLine} />}
                </View>
                <View style={styles.progressText}>
                  <Text style={[styles.historyStatus, { color }]}>{phase.label}</Text>
                  {event ? <Text style={styles.historyDate}>{new Date(event.createdAt).toLocaleString("pt-BR")}</Text>
                    : index === 0 ? <Text style={styles.historyDate}>{new Date(order.createdAt).toLocaleString("pt-BR")}</Text>
                    : phase.state === "unrecorded" ? <Text style={styles.historyDate}>Sem registro desta etapa</Text> : null}
                </View>
              </View>
            );
          })}
          {trackingCode ? (
            <View style={styles.tracking}>
              <Text selectable style={styles.addrText}>{trackingCode}</Text>
              {order.shippingType === "CORREIOS" && <TouchableOpacity
                accessibilityRole="link"
                onPress={() => void Linking.openURL("https://rastreamento.correios.com.br/app/").catch(() => {
                  Alert.alert("Rastreamento indisponível", "Tente abrir o rastreamento novamente.");
                })}
              >
                <Text style={styles.trackingLink}>Rastrear nos Correios</Text>
              </TouchableOpacity>}
            </View>
          ) : null}
        </View>

        {/* Código Pix somente enquanto a cobrança está realmente aguardando. */}
        {pixPayable && payment?.pixCode ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>💠 Pague com Pix</Text>
            <Text style={styles.pixInstr}>Copie o código e pague no aplicativo do seu banco</Text>
            <View style={styles.pixBox}>
              <Text style={styles.pixCode} selectable numberOfLines={6}>
                {payment.pixCode}
              </Text>
            </View>
            {payment.pixExpiration ? (
              <Text style={styles.pixExp}>
                ⏱️ Válido até {new Date(payment.pixExpiration).toLocaleString("pt-BR")}
              </Text>
            ) : null}
          </View>
        ) : null}

        {pixUnderReview ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Pagamento em análise</Text>
            <Text style={styles.pixInstr}>
              O provedor já confirmou o pagamento para análise. Não pague o código Pix novamente.
            </Text>
          </View>
        ) : null}

        {payment?.method === "CARTAO_CREDITO" &&
        payment.status === "AGUARDANDO" &&
        payment.checkoutUrl ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Pagamento seguro por cartão</Text>
            <Text style={styles.pixInstr}>
              Continue no ambiente hospedado do provedor. O pedido só será aprovado
              após confirmação financeira.
            </Text>
            <TouchableOpacity
              style={styles.reviewBtn}
              onPress={() => Linking.openURL(payment.checkoutUrl ?? "")}
            >
              <Text style={styles.reviewBtnAction}>Continuar pagamento</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {payment?.method === "BOLETO" &&
        payment.status === "AGUARDANDO" &&
        payment.boletoUrl ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Boleto pendente</Text>
            {payment.boletoDigitableLine ? (
              <Text style={styles.pixCode} selectable>
                {payment.boletoDigitableLine}
              </Text>
            ) : null}
            <TouchableOpacity
              style={styles.reviewBtn}
              onPress={() => Linking.openURL(payment.boletoUrl ?? "")}
            >
              <Text style={styles.reviewBtnAction}>Abrir boleto</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Itens */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Itens do Pedido</Text>
          {order.items.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <ResilientProductImage
                sources={[item.productImage === undefined ? item.product?.images?.[0]?.url : item.productImage]}
                accessibilityLabel={item.productName}
                style={styles.itemImage}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName} numberOfLines={2}>{item.productName}</Text>
                {item.variationName && (
                  <Text style={styles.itemVariation}>{item.variationName}</Text>
                )}
                {!!item.sku && <Text style={styles.itemQty}>SKU {item.sku}</Text>}
                <Text style={styles.itemQty}>{item.quantity}× {fmt(item.unitPrice)}</Text>
              </View>
              <Text style={styles.itemTotal}>{fmt(item.totalPrice)}</Text>
            </View>
          ))}
        </View>

        {/* Totais */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Resumo Financeiro</Text>
          <Row label="Subtotal" value={fmt(order.subtotal)} />
          <Row
            label={`Frete — ${shippingLabel[order.shippingType] ?? order.shippingType}`}
            value={order.shippingPrice === 0 ? "Grátis" : fmt(order.shippingPrice)}
            valueColor={order.shippingPrice === 0 ? Colors.success : undefined}
          />
          {order.discount > 0 && (
            <Row label="Desconto" value={`−${fmt(order.discount)}`} valueColor={Colors.success} />
          )}
          <View style={styles.totalDivider} />
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{fmt(order.total)}</Text>
          </View>
        </View>

        {/* Pagamento */}
        {payment && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Pagamento</Text>
            <Row label="Método" value={paymentMethodLabel[payment.method] ?? payment.method} />
            <Row
              label="Status"
              value={paymentStatusConfig[payment.status]?.label ?? payment.status}
              valueColor={paymentStatusConfig[payment.status]?.color}
            />
            {payment.paidAt && (
              <Row label="Pago em" value={new Date(payment.paidAt).toLocaleDateString("pt-BR")} />
            )}
            {payment.method === "CARTAO_CREDITO" &&
            payment.installmentCount ? (
              <Row
                label="Parcelas"
                value={`${payment.installmentCount}x${
                  payment.installmentValue
                    ? ` de ${fmt(payment.installmentValue)}`
                    : ""
                }`}
              />
            ) : null}
          </View>
        )}

        {/* Endereço */}
        {order.address && order.shippingType !== "RETIRADA" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Endereço de Entrega</Text>
            <Text style={styles.addrText}>
              {order.address.street}, {order.address.number}
              {order.address.complement ? ` — ${order.address.complement}` : ""}
            </Text>
            <Text style={styles.addrText}>{order.address.neighborhood}</Text>
            <Text style={styles.addrText}>
              {order.address.city}/{order.address.state} — CEP {order.address.zipCode}
            </Text>
          </View>
        )}

        {order.shippingType === "RETIRADA" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Retirada na Loja</Text>
            <Text style={styles.addrText}>
              KA Bijoux — Itaúna/MG{"\n"}
              {order.status === "PRONTO_PARA_RETIRADA"
                ? "Seu pedido já está disponível na loja."
                : order.status === "ENTREGUE"
                  ? "Retirada concluída."
                  : "Aguarde o status Pronto para retirada antes de ir à loja."}
            </Text>
          </View>
        )}

        {/* Avaliar produtos (apenas pedidos entregues) */}
        {order.status === "ENTREGUE" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Avalie seus produtos</Text>
            <Text style={styles.addrText}>Sua opinião ajuda outros clientes!</Text>
            <View style={{ gap: 8, marginTop: 10 }}>
              {order.items.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.reviewBtn}
                  onPress={() => router.push({
                    pathname: "/avaliar/[productId]",
                    params: { productId: item.productId, productName: item.productName },
                  } as Parameters<typeof router.push>[0])}
                  activeOpacity={0.7}
                >
                  <Text style={styles.reviewBtnText} numberOfLines={1}>{item.productName}</Text>
                  <Text style={styles.reviewBtnAction}>Avaliar ⭐</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Histórico */}
        {statusHistory.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Histórico</Text>
            {statusHistory.map((h) => {
              const sc = statusConfig[h.status];
              return (
                <View key={h.id} style={styles.historyRow}>
                  <View style={[styles.historyDot, { backgroundColor: sc?.color ?? Colors.textMuted }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.historyStatus, { color: sc?.color ?? Colors.textMuted }]}>
                      {sc?.label ?? h.status}
                    </Text>
                    {h.note && <Text style={styles.historyNote}>{h.note}</Text>}
                    <Text style={styles.historyDate}>
                      {new Date(h.createdAt).toLocaleString("pt-BR")}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value, valueColor }: { label: string; value: string; valueColor?: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, valueColor ? { color: valueColor } : null]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: Spacing.base, paddingVertical: 12,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: Colors.surface, alignItems: "center", justifyContent: "center", ...Shadows.sm,
  },
  title:     { flex: 1, fontSize: FontSizes.base, fontWeight: "800", color: Colors.textPrimary, textAlign: "center" },
  errorText: { fontSize: FontSizes.base, color: Colors.textMuted },
  reviewBtn: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    backgroundColor: Colors.pinkSoft, borderRadius: BorderRadius.lg,
    paddingHorizontal: 14, paddingVertical: 10,
  },
  reviewBtnText: { fontSize: FontSizes.sm, color: Colors.textPrimary, fontWeight: "500", flex: 1 },
  reviewBtnAction: { fontSize: FontSizes.sm, color: Colors.primary, fontWeight: "700", marginLeft: 8 },
  content:   { paddingHorizontal: Spacing.base, gap: 12 },

  statusBanner: {
    flexDirection: "row", alignItems: "center", gap: 14,
    borderRadius: BorderRadius["2xl"], padding: 16,
  },
  statusLabel: { fontSize: FontSizes.md, fontWeight: "800" },
  statusDate:  { fontSize: FontSizes.xs, color: Colors.textMuted, marginTop: 2 },

  card:      { backgroundColor: Colors.surface, borderRadius: BorderRadius["2xl"], padding: 16, ...Shadows.sm },
  cardTitle: { fontSize: FontSizes.md, fontWeight: "700", color: Colors.textPrimary, marginBottom: 12 },

  pixInstr: { fontSize: FontSizes.xs, color: Colors.textMuted, marginBottom: 10 },
  pixBox:   { backgroundColor: Colors.background, borderRadius: BorderRadius.lg, padding: 12, borderWidth: 1, borderColor: Colors.pinkLight },
  pixCode:  { fontSize: FontSizes.xs, fontFamily: "monospace", color: Colors.textPrimary, lineHeight: 18 },
  pixExp:   { fontSize: FontSizes.xs, color: Colors.warning, fontWeight: "600", marginTop: 8 },

  itemRow:     { flexDirection: "row", gap: 12, marginBottom: 12, alignItems: "flex-start" },
  itemImage:   { width: 56, height: 56, borderRadius: BorderRadius.lg, backgroundColor: Colors.pinkPale },
  itemName:    { fontSize: FontSizes.sm, fontWeight: "600", color: Colors.textPrimary, lineHeight: 18 },
  itemVariation: { fontSize: FontSizes.xs, color: Colors.textMuted, marginTop: 2 },
  itemQty:     { fontSize: FontSizes.xs, color: Colors.textMuted, marginTop: 4 },
  itemTotal:   { fontSize: FontSizes.sm, fontWeight: "700", color: Colors.primary },

  row:          { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  rowLabel:     { fontSize: FontSizes.sm, color: Colors.textMuted },
  rowValue:     { fontSize: FontSizes.sm, fontWeight: "600", color: Colors.textPrimary },
  totalDivider: { height: 1, backgroundColor: Colors.border, marginVertical: 8 },
  totalRow:     { flexDirection: "row", justifyContent: "space-between" },
  totalLabel:   { fontSize: FontSizes.base, fontWeight: "700", color: Colors.textPrimary },
  totalValue:   { fontSize: FontSizes.lg, fontWeight: "900", color: Colors.primary },

  addrText: { fontSize: FontSizes.sm, color: Colors.textSecondary, lineHeight: 22 },

  deliveryMethod: { color: Colors.textSecondary, fontSize: FontSizes.sm },
  deliveryEstimate: { color: Colors.textPrimary, fontSize: FontSizes.sm, fontWeight: "700", marginTop: 4 },
  progressRow: { flexDirection: "row", gap: 10, marginTop: 8 },
  progressRail: { width: 20, alignItems: "center" },
  progressLine: { flex: 1, width: 2, backgroundColor: Colors.border, marginTop: 3 },
  progressText: { flex: 1, paddingBottom: 7 },
  tracking: { marginTop: 12, gap: 6 },
  trackingLink: { color: Colors.primaryDark, fontWeight: "700", paddingVertical: 8 },

  historyRow:    { flexDirection: "row", gap: 12, marginBottom: 12 },
  historyDot:    { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
  historyStatus: { fontSize: FontSizes.sm, fontWeight: "700" },
  historyNote:   { fontSize: FontSizes.xs, color: Colors.textMuted, marginTop: 2 },
  historyDate:   { fontSize: FontSizes.xs, color: Colors.textMuted, marginTop: 2 },
});
