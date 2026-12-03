import { Platform } from "react-native";

/** Older installed Android binaries can receive tracking by OTA without push modules. */
let notifications: typeof import("expo-notifications") | null = null;
if (Platform.OS === "ios" || Platform.OS === "android") {
  try {
    notifications = require("expo-notifications") as typeof import("expo-notifications");
  } catch {
    // The order history remains usable until a binary with native push is installed.
  }
}
export const nativeNotifications = notifications;
