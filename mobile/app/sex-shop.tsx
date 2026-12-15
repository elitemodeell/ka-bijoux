import { useEffect, useState, type ComponentProps } from "react";
import { ActivityIndicator, PixelRatio, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Stack, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { useAgeVerification } from "@/hooks/useAgeVerification";
import { api, requestReviewedAppStoreCatalog } from "@/services/api";
import { ProductCard } from "@/components/product/ProductCard";

// The server returns only the individually reviewed APP_STORE selection.
// No WebView, web-catalogue fallback, local approval or persisted age decision.
export default function AdultStorefront() {
  const router = useRouter();
  const { owner, status, loading, failed, check } = useAgeVerification();
  const verified = Boolean(owner && status?.authenticated && status.state === "VERIFIED" && !loading && !failed);
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [catalog, setCatalog] = useState<{ owner: string; products: ComponentProps<typeof ProductCard>["product"][]; totalPages: number; busy: boolean; error: boolean } | null>(null);
  useEffect(() => { setPage(1); setCatalog(null); }, [owner]);
  useEffect(() => {
    if (!verified || !owner) { setCatalog(null); return; }
    const controller = new AbortController();
    requestReviewedAppStoreCatalog(true);
    setCatalog({ owner, products: [], totalPages: 0, busy: true, error: false });
    void api.get("/api/app-store/adult-catalog", { params: { page, pageSize: 12 }, signal: controller.signal, headers: { "x-ka-reviewed-catalog": "reviewed-v1" } }).then(response => {
      if (controller.signal.aborted) return;
      const data = response.data?.data;
      if (!Array.isArray(data?.products)) throw Error("Invalid catalogue");
      setCatalog({ owner, products: data.products, totalPages: Number(data.totalPages) || 0, busy: false, error: false });
    }).catch(() => { if (!controller.signal.aborted) setCatalog({ owner, products: [], totalPages: 0, busy: false, error: true }); });
    return () => controller.abort();
  }, [owner, verified, page, retry]);
  const current = catalog?.owner === owner && verified ? catalog : null;
  useEffect(() => {
    if (!loading && !failed && !verified) router.replace("/acesso-18");
  }, [loading, failed, verified, router]);
  return <SafeAreaView style={styles.safe} edges={["bottom"]}>
    <Stack.Screen options={{ headerShown: true, title: "Sex Shop +18", headerBackButtonDisplayMode: "minimal" }} />
    <ScrollView contentContainerStyle={styles.content}>
      <LinearGradient colors={["#43051e", "#900b42", "#d71566"]} style={styles.hero}>
        <Text style={styles.badge}>+18</Text><View style={styles.gold} />
        <Text style={styles.title}>Sex Shop +18</Text>
        <Text style={styles.white}>Um espaço exclusivo para maiores de 18 anos.</Text>
      </LinearGradient>
      <View style={styles.card}>
        {loading ? <><ActivityIndicator color="#900b42" /><Text style={styles.copy}>Consultando seu acesso…</Text></> : failed ? <>
          <Text accessibilityRole="alert" style={styles.copy}>Não foi possível consultar seu acesso agora.</Text>
          <TouchableOpacity style={styles.button} accessibilityRole="button" onPress={() => void check()}><Text style={styles.white}>Tentar novamente</Text></TouchableOpacity>
        </> : verified ? <>
          <Text style={styles.heading}>Maioridade comprovada</Text>
          {!current || current.busy ? <ActivityIndicator accessibilityLabel="Carregando seleção autorizada" color="#900b42" /> : current.error ? <>
            <Text accessibilityRole="alert" style={styles.copy}>Não foi possível carregar os produtos agora. Tente novamente.</Text>
            <TouchableOpacity accessibilityRole="button" style={styles.button} onPress={() => setRetry(value => value + 1)}><Text style={styles.white}>Tentar novamente</Text></TouchableOpacity>
          </> : !current.products.length ? <Text style={styles.copy}>Nenhum produto autorizado está disponível nesta seleção no momento.</Text> : <>
            <Text style={styles.copy}>Confira a seleção disponível para você.</Text>
          </>}
        </> : <Text style={styles.copy}>Consultando seu acesso…</Text>}
      </View>
      {current && !current.busy && !current.error && current.products.length > 0 && <>
        <View style={styles.grid}>{current.products.map(product => <View key={product.id} style={[styles.cell, { minWidth: 156 * PixelRatio.getFontScale() }]}><ProductCard product={product} compact preserveEntireImage /></View>)}</View>
        <View style={styles.pages}>
          {page > 1 && <TouchableOpacity accessibilityRole="button" style={styles.linkButton} onPress={() => setPage(value => value - 1)}><Text style={styles.link}>Anterior</Text></TouchableOpacity>}
          <Text style={styles.copy}>{page} / {current.totalPages}</Text>
          {page < current.totalPages && <TouchableOpacity accessibilityRole="button" style={styles.linkButton} onPress={() => setPage(value => value + 1)}><Text style={styles.link}>Próxima</Text></TouchableOpacity>}
        </View>
      </>}
      <TouchableOpacity style={styles.button} accessibilityRole="button" onPress={() => router.replace("/(tabs)")}><Text style={styles.white}>Voltar para a loja</Text></TouchableOpacity>
      <TouchableOpacity style={styles.linkButton} accessibilityRole="button" onPress={() => router.push("/(tabs)/carrinho")}><Text style={styles.link}>Meu carrinho</Text></TouchableOpacity>
    </ScrollView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff7fa" },
  content: { padding: 20, gap: 18, paddingBottom: 28, width: "100%", maxWidth: 540, alignSelf: "center" },
  hero: { borderRadius: 24, padding: 25, alignItems: "center", gap: 12 },
  badge: { color: "#fff", fontSize: 38, fontStyle: "italic", fontWeight: "800" },
  gold: { width: 58, height: 7, borderTopWidth: 2, borderTopColor: "#edc46e", borderTopLeftRadius: 30, transform: [{ rotate: "-7deg" }] },
  title: { color: "#fff", fontFamily: "PlayfairDisplay", fontSize: 28, textAlign: "center" },
  white: { color: "#fff", fontFamily: "Inter", fontSize: 15, lineHeight: 23, fontWeight: "600", textAlign: "center" },
  card: { padding: 23, gap: 15, backgroundColor: "#fff", borderWidth: 1, borderColor: "#efd9e3", borderRadius: 22 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  cell: { width: "48%", flexGrow: 1 },
  pages: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  heading: { color: "#59082d", fontFamily: "Inter", fontSize: 21, lineHeight: 29, fontWeight: "600" },
  copy: { color: "#6b5b60", fontFamily: "Inter", fontSize: 15, lineHeight: 23 },
  button: { minHeight: 52, padding: 15, borderRadius: 14, backgroundColor: "#900b42", alignItems: "center", justifyContent: "center" },
  linkButton: { minHeight: 48, padding: 12, alignItems: "center", justifyContent: "center" },
  link: { color: "#900b42", fontFamily: "Inter", fontSize: 15, fontWeight: "600" },
});
