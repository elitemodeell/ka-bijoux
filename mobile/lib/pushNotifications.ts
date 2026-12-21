import Constants from "expo-constants";
import type { DevicePushToken } from "expo-notifications";
import { nativeNotifications } from "@/lib/native-notifications";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { notificationsApi } from "@/services/api";

const DEVICE_TOKEN_KEY = "ka-expo-push-token";
let generation = 0;
let pendingWrite: Promise<unknown> = Promise.resolve();
let loggingOut = false;
let synced: { customerId: string; token: string } | undefined;

const isNative = Platform.OS === "android" || Platform.OS === "ios";
const tokenRequests=new Map<string,Promise<{data:string}>>();

if (isNative && nativeNotifications) {
  nativeNotifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function registerPushToken(
  customerId: string,
  requestPermission = false,
  devicePushToken?: DevicePushToken,
): Promise<"enabled" | "denied" | "unavailable"> {
  const Notifications = nativeNotifications;
  if (!isNative || !Notifications || loggingOut) return "unavailable";
  const currentGeneration = generation;
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("orders", {
      name: "Atualizações de pedidos",
      importance: Notifications.AndroidImportance.HIGH,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
    });
  }

  let permission = await Notifications.getPermissionsAsync();
  if (!permission.granted && permission.canAskAgain && requestPermission) {
    permission = await Notifications.requestPermissionsAsync();
  }
  if (currentGeneration !== generation || loggingOut) return "unavailable";

  if (!permission.granted) {
    const previous = await SecureStore.getItemAsync(DEVICE_TOKEN_KEY);
    if (previous && currentGeneration === generation && !loggingOut) {
      const removal = pendingWrite.catch(() => undefined).then(async () => {
        if (currentGeneration !== generation || loggingOut) return;
        await notificationsApi.removePushToken(previous);
        await SecureStore.deleteItemAsync(DEVICE_TOKEN_KEY);
        synced = undefined;
      });
      pendingWrite = removal;
      await removal;
    }
    return "denied";
  }

  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) return "unavailable";

  // Coalesce only the provider network request, not permission checks. A fresh
  // foreground event must still notice revocation or an account/token change.
  const key=JSON.stringify([currentGeneration,customerId,projectId,devicePushToken??null]);
  let tokenRequest=tokenRequests.get(key);
  if(!tokenRequest){
    const pending=Notifications.getExpoPushTokenAsync({projectId,devicePushToken}).finally(()=>{if(tokenRequests.get(key)===pending)tokenRequests.delete(key);});
    tokenRequests.set(key,pending);tokenRequest=pending;
  }
  const { data: token } = await tokenRequest;
  if (currentGeneration !== generation || loggingOut) return "unavailable";
  if(!(await Notifications.getPermissionsAsync()).granted)return "denied";
  if (currentGeneration !== generation || loggingOut) return "unavailable";

  const write = pendingWrite.catch(() => undefined).then(async () => {
    if (currentGeneration !== generation || loggingOut) return;
    if (synced?.customerId === customerId && synced.token === token) return;

    const previous = await SecureStore.getItemAsync(DEVICE_TOKEN_KEY);
    if (previous && previous !== token) await notificationsApi.removePushToken(previous);
    if (currentGeneration !== generation || loggingOut) return;
    await SecureStore.setItemAsync(DEVICE_TOKEN_KEY, token);
    await notificationsApi.savePushToken(token);
    synced = { customerId, token };
  });
  pendingWrite = write;
  await write;
  return currentGeneration === generation && !loggingOut ? "enabled" : "unavailable";
}

export async function unregisterPushToken(): Promise<void> {
  generation += 1;
  loggingOut = true;
  synced = undefined;
  try {
    await pendingWrite.catch(() => undefined);
    const token = await SecureStore.getItemAsync(DEVICE_TOKEN_KEY);
    if (token) {
      await notificationsApi.removePushToken(token);
      await SecureStore.deleteItemAsync(DEVICE_TOKEN_KEY);
    }
  } catch {
    // The local token remains available for the next successful registration or removal.
  }
}

export function resumePushRegistration(): void {
  loggingOut = false;
}

export function resetPushRegistration(): void {
  generation += 1;
  synced = undefined;
}
