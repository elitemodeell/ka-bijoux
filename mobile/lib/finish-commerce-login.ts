import { Alert } from "react-native";
import { useRouter } from "expo-router";
import { parseCommerceReturn } from "@/lib/auth-return";
import { useCartStore } from "@/stores/cartStore";
import { useCheckoutStore } from "@/stores/checkoutStore";

export async function finishCommerceLogin(router: ReturnType<typeof useRouter>, returnTo: unknown): Promise<boolean> {
  const selection = parseCommerceReturn(returnTo);
  if (!selection) return false;
  try {
    if (selection.mode === "buy") {
      const direct = await useCartStore.getState().buyNow(selection.productId, selection.quantity, selection.variationId);
      useCheckoutStore.getState().reset({ preserveAddress: true });
      router.replace({ pathname: "/checkout", params: { direct } });
    } else {
      await useCartStore.getState().addItem(selection.productId, selection.quantity, selection.variationId);
      router.replace("/(tabs)/carrinho");
    }
  } catch {
    Alert.alert("Selecione o produto novamente", "O produto ou a quantidade pode ter mudado durante o login.");
    router.replace({ pathname: "/produto/[id]", params: { id: selection.productId } });
  }
  return true;
}
