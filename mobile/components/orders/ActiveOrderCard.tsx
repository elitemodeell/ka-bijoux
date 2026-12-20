import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useCustomerOrders } from "@/hooks/useCustomerOrders";
import { customerOrderStatusLabel, ongoingCustomerOrders } from "@/lib/customer-orders";
import { getOrderDeliveryEstimate, getOrderProgress } from "@/lib/order-progress";
import { OrderPushActivation } from "@/components/orders/OrderPushActivation";
import { Colors } from "@/constants/theme";
import { useAuthStore } from "@/stores/authStore";

export function ActiveOrderCard() {
  const router = useRouter();
  const customerId = useAuthStore(state => state.customer?.id);
  const { orders, loading, error, refresh } = useCustomerOrders();
  const active = ongoingCustomerOrders(orders);
  const order = active[0];
  if (!loading && !error && !order) return null;
  if (!order) return <View style={styles.card}>
    {loading ? <><ActivityIndicator color={Colors.primary} /><Text style={styles.text}>Buscando seus pedidos…</Text></>
      : <><Text style={styles.title}>Não foi possível carregar seus pedidos</Text><TouchableOpacity accessibilityRole="button" onPress={refresh}><Text style={styles.link}>Tentar novamente</Text></TouchableOpacity></>}
  </View>;
  const estimate = getOrderDeliveryEstimate(order);
  return <View style={styles.card}>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Acompanhar pedido ${order.orderNumber}: ${customerOrderStatusLabel(order)}`} onPress={() => router.push(`/pedidos/${order.id}`)} style={styles.row}>
      <View style={styles.icon}><Ionicons name="cube-outline" size={28} color={Colors.primary} /></View>
      <View style={styles.copy}>
        <Text style={styles.eyebrow}>SUA COMPRA EM ANDAMENTO</Text>
        <Text style={styles.title}>{customerOrderStatusLabel(order)}</Text>
        <Text style={styles.text} numberOfLines={2}>{order.items.map(item => item.productName).join(", ")}</Text>
        <Text style={styles.text}>{order.orderNumber}</Text>
      </View>
      <Ionicons name="chevron-forward" size={22} color={Colors.primary} />
    </TouchableOpacity>
    <View accessibilityLabel={`Etapa atual: ${customerOrderStatusLabel(order)}`} style={styles.progress}>
      {getOrderProgress(order).map(phase => <View key={phase.label} style={[styles.segment, (phase.state === "complete" || phase.state === "current") && styles.complete]} />)}
    </View>
    {estimate && <Text style={styles.text}>Prazo informado na compra: {estimate}</Text>}
    {error && <Text style={styles.text}>Não foi possível atualizar agora. Exibindo a última informação recebida.</Text>}
    <TouchableOpacity accessibilityRole="button" onPress={() => router.push(`/pedidos/${order.id}`)}><Text style={styles.link}>Acompanhar pedido</Text></TouchableOpacity>
    {active.length > 1 && <TouchableOpacity accessibilityRole="button" onPress={() => router.push("/pedidos")}><Text style={styles.link}>Ver todos os {active.length} pedidos em andamento</Text></TouchableOpacity>}
    {customerId && <OrderPushActivation customerId={customerId} />}
  </View>;
}

const styles = StyleSheet.create({
  card: { backgroundColor: "#fff", borderRadius: 20, borderWidth: 1, borderColor: "#f2cfda", marginHorizontal: 16, marginBottom: 16, padding: 18, gap: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  icon: { backgroundColor: "#fff0f5", padding: 12, borderRadius: 16 },
  copy: { flex: 1, gap: 4 },
  eyebrow: { color: Colors.primary, fontSize: 10, fontWeight: "700", letterSpacing: 1 },
  title: { color: Colors.textPrimary, fontSize: 18, fontWeight: "800" },
  text: { color: Colors.textSecondary, fontSize: 13 },
  link: { color: Colors.primaryDark, fontWeight: "700", fontSize: 14 },
  progress: { flexDirection: "row", gap: 4 },
  segment: { flex: 1, height: 4, borderRadius: 3, backgroundColor: "#eee8eb" },
  complete: { backgroundColor: Colors.primary },
});
