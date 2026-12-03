import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { productsApi, shippingApi } from "@/services/api";
import { Button } from "@/components/ui/Button";
import { Colors } from "@/constants/theme";
import { formatCatalogDisplayTitle } from "@shared/product-display-title";
import { goBackOr } from "@/lib/navigation";

interface EstimateOption { id: string; name: string; description: string; price: number; estimatedDays?: number; available: boolean }

export default function DeliveryEstimate() {
  const router = useRouter();
  const params = useLocalSearchParams<{ productId?: string; variationId?: string; quantity?: string }>();
  const productId = typeof params.productId === "string" ? params.productId : "";
  const variationId = typeof params.variationId === "string" ? params.variationId : undefined;
  const quantity = Math.max(1, Math.min(99, Math.floor(Number(params.quantity) || 1)));
  const [name, setName] = useState("");
  const [zip, setZip] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [options, setOptions] = useState<EstimateOption[] | null>(null);
  useEffect(() => {
    let current = true;
    setName("");
    if (productId) productsApi.getById(productId).then(({ data }) => {
      if (current) setName(data.data.product.name);
    }).catch(() => { if (current) setError("Produto indisponível. Volte à vitrine e escolha outro produto."); });
    return () => { current = false; };
  }, [productId]);
  async function calculate() {
    setOptions(null);
    if (!/^\d{8}$/.test(zip)) { setError("Informe um CEP com 8 dígitos."); return; }
    if (!productId || !name) { setError("Escolha um produto na vitrine antes de calcular."); return; }
    setError(""); setBusy(true);
    try {
      const { data } = await shippingApi.estimate(zip, { productId, variationId, quantity });
      setOptions(data.data.options.filter((option: EstimateOption) => option.available));
    } catch (failure: unknown) {
      const response = failure as { response?: { data?: { error?: string } } };
      setError(response.response?.data?.error || "Não foi possível consultar a entrega. Tente novamente.");
    } finally { setBusy(false); }
  }
  return <SafeAreaView style={styles.safe}>
    <View style={styles.header}>
      <TouchableOpacity onPress={() => goBackOr(router, "/")} accessibilityLabel="Voltar" style={styles.back}><Ionicons name="arrow-back" size={25} color="#fff" /></TouchableOpacity>
      <Text style={styles.headerText}>Calcular entrega pelo CEP</Text>
    </View>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Consulte a entrega</Text>
      <Text style={styles.body}>Estimativa para {quantity} {quantity === 1 ? "unidade" : "unidades"} de:</Text>
      {name ? <Text style={styles.product}>{formatCatalogDisplayTitle(name, productId)}</Text> : productId ? <ActivityIndicator color={Colors.primary} /> : null}
      <Text style={styles.body}>O frete do pedido completo será confirmado no checkout, com todos os itens do carrinho.</Text>
      <Text style={styles.label}>CEP de destino</Text>
      <TextInput style={styles.input} value={zip.length > 5 ? `${zip.slice(0, 5)}-${zip.slice(5)}` : zip} onChangeText={(value) => { setZip(value.replace(/\D/g, "").slice(0, 8)); setOptions(null); setError(""); }} editable={!busy} keyboardType="number-pad" maxLength={9} placeholder="00000-000" accessibilityLabel="CEP de destino" returnKeyType="done" onSubmitEditing={calculate} />
      <Button label="Calcular entrega" loading={busy} onPress={calculate} disabled={busy || !name} />
      {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
      {options !== null && <View accessibilityLiveRegion="polite">
        {options.length === 0 && <Text style={styles.body}>Não há modalidade disponível para este CEP e produto.</Text>}
        {options.map((option) => <View key={option.id} style={styles.option}>
          <Text style={styles.product}>{option.name}</Text><Text style={styles.body}>{option.description}</Text>
          <Text style={styles.price}>{option.price.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</Text>
          {option.estimatedDays != null && <Text style={styles.body}>Prazo estimado: {option.estimatedDays} dias úteis</Text>}
        </View>)}
      </View>}
      {!!productId && <TouchableOpacity style={styles.productLink} onPress={() => router.replace({ pathname: "/produto/[id]", params: { id: productId } })}><Text style={styles.link}>Ver produto e selecionar opções</Text></TouchableOpacity>}
    </ScrollView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" }, header: { backgroundColor: "#72001D", flexDirection: "row", alignItems: "center", padding: 12, gap: 10 },
  back: { width: 44, height: 44, justifyContent: "center", alignItems: "center" }, headerText: { color: "#fff", fontWeight: "700", fontSize: 17, flexShrink: 1 },
  content: { padding: 20, gap: 15 }, title: { fontSize: 25, fontWeight: "700" }, body: { fontSize: 15, color: "#555", lineHeight: 22 },
  product: { fontSize: 18, fontWeight: "700" }, label: { fontSize: 16, fontWeight: "600", marginTop: 10 },
  input: { borderWidth: 1, borderColor: "#ccc", borderRadius: 12, padding: 14, fontSize: 20, color: "#111" },
  error: { color: "#9B1633", fontSize: 15, lineHeight: 22 }, option: { borderWidth: 1, borderColor: "#ddd", borderRadius: 12, padding: 15, gap: 6, marginTop: 12 },
  price: { fontSize: 21, fontWeight: "800" }, productLink: { paddingVertical: 14 }, link: { color: Colors.primary, fontWeight: "600", textDecorationLine: "underline" },
});
