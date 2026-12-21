import { useState } from "react";
import { Alert, Linking, Platform, Text, TouchableOpacity } from "react-native";
import { registerPushToken } from "@/lib/pushNotifications";
import { Colors } from "@/constants/theme";

export function OrderPushActivation({ customerId }: { customerId: string }) {
  const [busy, setBusy] = useState(false);
  const [enabledFor, setEnabledFor] = useState<string>();
  if (Platform.OS === "web") return null;
  async function enable() {
    setBusy(true);
    try {
      const status = await registerPushToken(customerId, true);
      if (status === "enabled") setEnabledFor(customerId);
      else if (status === "denied") Alert.alert("Permitir avisos", "Ative as notificações da KA Bijoux nos ajustes do celular.", [
        { text: "Agora não", style: "cancel" },
        { text: "Abrir ajustes", onPress: () => void Linking.openSettings().catch(() => {}) },
      ]);
      else Alert.alert("Avisos indisponíveis", "Não foi possível ativar os avisos neste aparelho. Você pode acompanhar o pedido nesta tela.");
    } catch { Alert.alert("Avisos indisponíveis", "Não foi possível registrar este celular. Confira a conexão e tente novamente."); }
    finally { setBusy(false); }
  }
  return <TouchableOpacity accessibilityRole="button" disabled={busy || enabledFor === customerId}
    onPress={() => void enable()} style={{ paddingVertical: 14 }}>
    <Text style={{ color: Colors.primaryDark, fontWeight: "600" }}>{enabledFor === customerId ? "Avisos de pedidos ativados neste celular" : busy ? "Ativando avisos…" : "Ativar notificações deste pedido no celular"}</Text>
  </TouchableOpacity>;
}
