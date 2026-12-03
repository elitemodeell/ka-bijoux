import { useCallback, useRef, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import { ordersApi } from "@/services/api";
import { useAuthStore } from "@/stores/authStore";
import { readCustomerOrders, type CustomerOrder } from "@/lib/customer-orders";

export function useCustomerOrders() {
  const customerId = useAuthStore(state => state.customer?.id);
  const [snapshot, setSnapshot] = useState<{ customerId: string; orders: CustomerOrder[] }>();
  const [failure, setFailure] = useState<string>();
  const [refreshing, setRefreshing] = useState(false);
  const refreshRef = useRef<() => void>(() => {});
  useFocusEffect(useCallback(() => {
    if (!customerId) return;
    let active = true;
    let inFlight = false;
    const controller = new AbortController();
    setFailure(undefined);
    setRefreshing(false);
    const load = async (manual = false) => {
      if (inFlight || !active) return;
      inFlight = true;
      if (manual) setRefreshing(true);
      try {
        const response = await ordersApi.list(controller.signal);
        const orders = readCustomerOrders(response.data.data, customerId);
        if (active) {
          setSnapshot({ customerId, orders });
          setFailure(undefined);
        }
      } catch {
        if (active) setFailure(customerId);
      } finally {
        inFlight = false;
        if (active) setRefreshing(false);
      }
    };
    refreshRef.current = () => void load(true);
    void load();
    const subscription = AppState.addEventListener("change", state => {
      if (state === "active") void load();
    });
    const interval = setInterval(() => {
      if (AppState.currentState === "active") void load();
    }, 20_000);
    return () => {
      active = false;
      controller.abort();
      clearInterval(interval);
      subscription.remove();
      refreshRef.current = () => {};
    };
  }, [customerId]));
  const error = !!customerId && failure === customerId;
  const ownedSnapshot = snapshot?.customerId === customerId ? snapshot : undefined;
  return {
    orders: ownedSnapshot?.orders ?? [],
    loading: !!customerId && snapshot?.customerId !== customerId && !error,
    error, refreshing,
    refresh: useCallback(() => refreshRef.current(), []),
  };
}
