import { Platform } from "react-native";
import * as Haptics from "expo-haptics";

export async function triggerSelectionHaptic(): Promise<void> {
  try {
    if (Platform.OS === "android") {
      await Haptics.performAndroidHapticsAsync(
        Haptics.AndroidHaptics.Segment_Tick,
      );
      return;
    }

    await Haptics.selectionAsync();
  } catch {
    // Ignore when haptics are unsupported on simulators or muted devices.
  }
}

export async function triggerImpactHaptic(
  style: "light" | "medium" = "light",
): Promise<void> {
  try {
    if (Platform.OS === "android") {
      await Haptics.performAndroidHapticsAsync(
        style === "medium"
          ? Haptics.AndroidHaptics.Long_Press
          : Haptics.AndroidHaptics.Context_Click,
      );
      return;
    }

    await Haptics.impactAsync(
      style === "medium"
        ? Haptics.ImpactFeedbackStyle.Medium
        : Haptics.ImpactFeedbackStyle.Light,
    );
  } catch {
    // Ignore when haptics are unsupported.
  }
}

export async function triggerConfirmHaptic(): Promise<void> {
  try {
    if (Platform.OS === "android") {
      await Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm);
      return;
    }

    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // Ignore when haptics are unsupported.
  }
}
