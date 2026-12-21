import { useEffect, useState } from "react";
import { ActivityIndicator, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Stack, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { useAgeVerification } from "@/hooks/useAgeVerification";
import { AGE_UNAVAILABLE_MESSAGE, agePrimaryAction, ageStatusCopy, normalizeServerAgeStatus } from "@/lib/age-assurance";
import { authEntryRoute } from "@/lib/auth-return";
import { LEGAL_LINKS } from "@/lib/legalLinks";
import { Colors } from "@/constants/theme";
import { useAuthStore } from '@/stores/authStore';
import { fetchAdultPage, INITIAL_ADULT_FILTER } from '@/services/adult-catalog';

// A verified age never bypasses APP_STORE catalogue or private-media checks.
export default function AdultAccessInformation() {
  return <ApprovedAdultAccessInformation />;
}

function ApprovedAdultAccessInformation() {
  const router = useRouter();
  const { owner, status, failed, loading, check } = useAgeVerification();
  const [privacyExpanded, setPrivacyExpanded] = useState(false);
  const display = status ?? normalizeServerAgeStatus(owner ? { authenticated: true } : null);
  const copy = ageStatusCopy(display);
  const action = agePrimaryAction(display, failed);
  useEffect(() => {
    if (owner && !loading && !failed && status?.authenticated && (status.state === "VERIFIED" || status.state === "REVIEW_DEMO")) {
      const token=useAuthStore.getState().token;
      // Start without delaying navigation; the destination joins this request.
      if(token) void fetchAdultPage(owner,token,INITIAL_ADULT_FILTER,1,undefined,true).catch(()=>{});
      router.replace("/sex-shop");
    }
  }, [owner, loading, failed, status, router]);
  useEffect(() => {
    if (loading || failed || status?.state !== "PENDING") return;
    const timer = setTimeout(() => { void check(); }, 5000);
    return () => clearTimeout(timer);
  }, [loading, failed, status, check]);
  function continueFlow() {
    if (action.kind === "login") router.push(authEntryRoute("/(auth)/entrada", "/acesso-18"));
    else if (status?.state === "VERIFIED" || status?.state === "REVIEW_DEMO") router.replace("/sex-shop");
    else if (action.kind === "store") router.replace("/(tabs)");
    else void check(true);
  }
  return <SafeAreaView style={styles.safe} edges={["bottom"]}>
    <Stack.Screen options={{ headerShown: true, title: "Sex Shop +18", headerTintColor: Colors.primaryDark, headerBackButtonDisplayMode: "minimal" }} />
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <LinearGradient colors={["#43051e", "#a00842", "#d71566"]} style={styles.hero}>
        <View accessible={false} accessibilityElementsHidden style={styles.badge}>
          <Text maxFontSizeMultiplier={1.15} style={styles.number}>+18</Text><View style={styles.gold} />
        </View>
        <Text style={styles.title}>Sex Shop +18</Text>
        <Text style={styles.subtitle}>Um espaço exclusivo para maiores de 18 anos.</Text>
      </LinearGradient>
      <View style={styles.card}>
        <Text style={styles.heading}>{loading ? "Consultando seu acesso…" : copy.title}</Text>
        <Text style={styles.paragraph}>{copy.message}</Text>
        {!owner && <Text style={styles.hint}>Entre ou crie sua conta para continuar.</Text>}
        {loading && <View style={styles.loading}><ActivityIndicator color={Colors.primaryDark} /><Text style={styles.hint}>Consultando sua verificação…</Text></View>}
        {failed && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>{AGE_UNAVAILABLE_MESSAGE}</Text>}
        <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: loading, busy: loading }} style={[styles.button, loading && styles.disabled]} disabled={loading} onPress={continueFlow}>
          <Text style={styles.buttonText}>{action.label}</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.privacy}>
        <Ionicons name="lock-closed-outline" size={17} color={Colors.primaryDark} />
        <Text style={styles.privacyText}>{status?.state === "REVIEW_DEMO" ? "A conta de demonstração é exclusiva da revisão da Google Play; clientes usam a verificação de maioridade." : "Sua maioridade é confirmada antes do acesso a esta categoria."}</Text>
      </View>
      <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded: privacyExpanded }} style={styles.detailsButton} onPress={() => setPrivacyExpanded(value => !value)}>
        <Text style={styles.link}>{privacyExpanded ? "Ocultar detalhes de privacidade" : "Saiba sobre sua privacidade"}</Text>
      </TouchableOpacity>
      {privacyExpanded && <View style={styles.details}>
        <Text style={styles.paragraph}>{status?.state === "REVIEW_DEMO" ? "Esta conta de demonstração não possui aprovação Didit. O acesso existe apenas para que a Google Play examine o conteúdo e as funcionalidades reais. Clientes precisam comprovar a maioridade para acessar esta categoria." : "Quando for necessária uma confirmação complementar, você será encaminhado à Didit para apresentar documento e selfie. A KA Bijoux registra somente o resultado e a validade da comprovação; não armazena cópias do documento, fotos ou biometria em seu sistema. Consulte a Política de Privacidade antes de continuar."}</Text>
        <TouchableOpacity accessibilityRole="link" onPress={() => { void Linking.openURL(LEGAL_LINKS.privacy).catch(() => undefined); }}><Text style={styles.link}>Política de Privacidade</Text></TouchableOpacity>
      </View>}
      {action.kind !== "store" && <TouchableOpacity accessibilityRole="button" style={styles.back} onPress={() => router.replace("/(tabs)")}><Text style={styles.link}>Continuar na loja</Text></TouchableOpacity>}
    </ScrollView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff7fa" },
  content: { padding: 20, gap: 16, paddingBottom: 28, width: "100%", maxWidth: 520, alignSelf: "center" },
  hero: { borderRadius: 24, paddingHorizontal: 22, paddingVertical: 26, gap: 12, alignItems: "center" },
  badge: { width: 90, height: 86, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#ff77ad", borderRadius: 22, backgroundColor: "#79042e" },
  number: { color: "#fff", fontFamily: "Inter", fontSize: 34, fontWeight: "800", fontStyle: "italic", letterSpacing: -2 },
  gold: { width: 52, height: 8, borderTopWidth: 2, borderTopColor: "#ecc875", borderTopLeftRadius: 30, borderTopRightRadius: 30, transform: [{ rotate: "-7deg" }] },
  title: { color: "#fff", fontSize: 27, fontFamily: "PlayfairDisplay", textAlign: "center" },
  subtitle: { color: "#fff", fontSize: 14, lineHeight: 21, fontFamily: "Inter", textAlign: "center" },
  card: { padding: 22, gap: 14, borderRadius: 22, backgroundColor: "#fff", borderColor: "#efd9e3", borderWidth: 1 },
  heading: { fontFamily: "Inter", fontWeight: "600", fontSize: 21, color: "#59082d" },
  paragraph: { fontFamily: "Inter", fontSize: 15, lineHeight: 23, color: Colors.textSecondary },
  hint: { fontFamily: "Inter", fontSize: 13, lineHeight: 20, color: Colors.textSecondary },
  loading: { gap: 10, alignItems: "center", flexDirection: "row", flexWrap: "wrap" },
  error: { fontFamily: "Inter", fontSize: 14, lineHeight: 21, color: "#8c153f" },
  button: { backgroundColor: "#900b42", borderRadius: 14, minHeight: 52, padding: 15, justifyContent: "center", alignItems: "center" },
  buttonText: { color: "#fff", fontFamily: "Inter", fontWeight: "600", fontSize: 15, textAlign: "center" },
  disabled: { opacity: 0.55 },
  privacy: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 8 },
  privacyText: { fontFamily: "Inter", fontSize: 12, lineHeight: 18, color: Colors.textSecondary, flex: 1 },
  detailsButton: { alignItems: "center", justifyContent: "center", minHeight: 44 },
  link: { color: "#900b42", fontFamily: "Inter", fontSize: 14, fontWeight: "600", textAlign: "center" },
  details: { gap: 16, padding: 18, borderRadius: 18, backgroundColor: "#f9eaf1" },
  back: { padding: 14, alignItems: "center", minHeight: 48 },
});
