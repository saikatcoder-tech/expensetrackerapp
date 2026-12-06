import { Platform } from "react-native";
import * as Haptics from "expo-haptics";

export type Feel = "select" | "light" | "success" | "warning";

// Haptics are decoration: unsupported hardware or the web must never surface an error.
export function haptic(feel: Feel = "light") {
  if (Platform.OS === "web") return;
  try {
    const request = feel === "select" ? Haptics.selectionAsync()
      : feel === "light" ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
      : Haptics.notificationAsync(feel === "success" ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning);
    request.catch(() => undefined);
  } catch {
    // Ignore devices without a haptic engine.
  }
}
