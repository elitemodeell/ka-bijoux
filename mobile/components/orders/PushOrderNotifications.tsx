import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { useRootNavigationState, useRouter } from "expo-router";
import { nativeNotifications } from "@/lib/native-notifications";
import { registerPushToken } from "@/lib/pushNotifications";
import { useAuthStore } from "@/stores/authStore";

const Notifications = nativeNotifications!;
export const PushOrderNotifications = nativeNotifications ? function PushOrderNotifications() {
  const customerId = useAuthStore((state) => state.customer?.id);
  const navigation = useRootNavigationState();
  const router = useRouter();
  const response = Notifications.useLastNotificationResponse();
  const handledResponse = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!customerId) return;
    const sync = () => void registerPushToken(customerId).catch(() => {});
    sync();
    const stateSubscription = AppState.addEventListener("change", (state) => {
      if (state === "active") sync();
    });
    const tokenSubscription = Notifications.addPushTokenListener((token) => {
      void registerPushToken(customerId, false, token).catch(() => {});
    });
    return () => {
      stateSubscription.remove();
      tokenSubscription.remove();
    };
  }, [customerId]);

  useEffect(() => {
    if (!navigation?.key || !customerId || !response) return;
    const { identifier, content } = response.notification.request;
    if (handledResponse.current === identifier) return;
    handledResponse.current = identifier;
    const { orderId, customerId: intendedCustomer } = content.data;
    if (intendedCustomer === customerId && typeof orderId === "string" && orderId) {
      router.push({ pathname: "/pedidos/[id]", params: { id: orderId } });
    }
    void Notifications.clearLastNotificationResponseAsync().catch(() => {});
  }, [customerId, navigation?.key, response, router]);

  return null;
} : function UnsupportedPushOrderNotifications() { return null; };
