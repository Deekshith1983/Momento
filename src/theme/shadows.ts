import { Platform, type ViewStyle } from "react-native";

export const shadows: Record<"none" | "sm" | "md" | "lg" | "xl", ViewStyle> = {
  none: {},
  sm: Platform.select({
    android: { elevation: 1 },
    ios: {
      shadowColor: "#1C1C19",
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.06,
      shadowRadius: 3,
    },
    default: {},
  }) as ViewStyle,
  md: Platform.select({
    android: { elevation: 4 },
    ios: {
      shadowColor: "#1C1C19",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 8,
    },
    default: {},
  }) as ViewStyle,
  lg: Platform.select({
    android: { elevation: 8 },
    ios: {
      shadowColor: "#1C1C19",
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.16,
      shadowRadius: 14,
    },
    default: {},
  }) as ViewStyle,
  xl: Platform.select({
    android: { elevation: 12 },
    ios: {
      shadowColor: "#1C1C19",
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.22,
      shadowRadius: 20,
    },
    default: {},
  }) as ViewStyle,
};
