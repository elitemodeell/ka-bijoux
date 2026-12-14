import { useEffect } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Stack, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { useAgeVerification } from "@/hooks/useAgeVerification";

// APP_STORE deliberately excludes adult products. No web-catalogue fallback,
// WebView or client-side approval: acknowledge proof without selling blocked items.
export default function AdultStorefront() {
  const router = useRouter();
  const { owner, status, loading, failed, check } = useAgeVerification();
  const verified = Boolean(owner && status?.authenticated && status.state === "VERIFIED" && !loading && !failed);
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
          <Text style={styles.copy}>Os produtos desta área ainda não estão disponíveis neste aplicativo.</Text>
          <Text style={styles.copy}>Você pode continuar comprando na seleção disponível da KA Bijoux.</Text>
        </> : <Text style={styles.copy}>Consultando seu acesso…</Text>}
      </View>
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
  heading: { color: "#59082d", fontFamily: "Inter", fontSize: 21, lineHeight: 29, fontWeight: "600" },
  copy: { color: "#6b5b60", fontFamily: "Inter", fontSize: 15, lineHeight: 23 },
  button: { minHeight: 52, padding: 15, borderRadius: 14, backgroundColor: "#900b42", alignItems: "center", justifyContent: "center" },
  linkButton: { minHeight: 48, padding: 12, alignItems: "center", justifyContent: "center" },
  link: { color: "#900b42", fontFamily: "Inter", fontSize: 15, fontWeight: "600" },
});
