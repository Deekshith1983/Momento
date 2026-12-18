import { Platform } from "react-native";

export type ThemeMode = "light" | "dark";

export const SPACING = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const RADIUS = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const FONT_FAMILY = {
  regular: "PlusJakartaSans_400Regular",
  medium: "PlusJakartaSans_500Medium",
  semibold: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
} as const;

export const SHADOWS = {
  soft: Platform.select({
    android: { elevation: 4 },
    ios: {
      shadowColor: "#0F172A",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 12,
    },
    default: {},
  }),
  floating: Platform.select({
    android: { elevation: 8 },
    ios: {
      shadowColor: "#0F172A",
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.18,
      shadowRadius: 16,
    },
    default: {},
  }),
} as const;

export type ThemeColors = {
  // Existing semantic tokens preserved for compatibility.
  background: string;
  surface: string;
  card: string;
  text: string;
  muted: string;
  primary: string;
  border: string;
  success: string;
  danger: string;

  // Material Design 3 & photo-app surface roles.
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  surfaceContainerLowest: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  onSurface: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
  error: string;
  errorContainer: string;
  onErrorContainer: string;
  successContainer: string;
  onSuccessContainer: string;
  scrim: string;
  ripple: string;
  glassFill: string;
};

export const lightTheme: ThemeColors = {
  background: "#F8F9FC",
  surface: "#FFFFFF",
  card: "#FFFFFF",
  text: "#18243E",
  muted: "#647084",
  primary: "#3D63DD",
  border: "#E5E9F2",
  success: "#239B66",
  danger: "#DC4C4C",

  onPrimary: "#FFFFFF",
  primaryContainer: "#DCE4FF",
  onPrimaryContainer: "#0E2564",
  secondaryContainer: "#E4EAF7",
  onSecondaryContainer: "#1E305C",
  surfaceContainerLowest: "#FFFFFF",
  surfaceContainerLow: "#F4F6FB",
  surfaceContainer: "#EEF1F8",
  surfaceContainerHigh: "#E7ECF5",
  onSurface: "#18243E",
  onSurfaceVariant: "#5A657A",
  outline: "#8C96AA",
  outlineVariant: "#E2E6F0",
  error: "#DC4C4C",
  errorContainer: "#FDECEC",
  onErrorContainer: "#7A1C1C",
  successContainer: "#E4F6ED",
  onSuccessContainer: "#0F5132",
  scrim: "rgba(15, 23, 42, 0.45)",
  ripple: "rgba(61, 99, 221, 0.16)",
  glassFill: "rgba(255, 255, 255, 0.86)",
};

export const darkTheme: ThemeColors = {
  background: "#0E131F",
  surface: "#172030",
  card: "#172030",
  text: "#F1F4FA",
  muted: "#A1AEC2",
  primary: "#86A5FF",
  border: "#2E3B52",
  success: "#55C995",
  danger: "#FF7777",

  onPrimary: "#0D2459",
  primaryContainer: "#263D78",
  onPrimaryContainer: "#DCE4FF",
  secondaryContainer: "#28354E",
  onSecondaryContainer: "#DCE5F7",
  surfaceContainerLowest: "#0B101B",
  surfaceContainerLow: "#131B2A",
  surfaceContainer: "#172030",
  surfaceContainerHigh: "#202C42",
  onSurface: "#F1F4FA",
  onSurfaceVariant: "#B0BDD0",
  outline: "#667691",
  outlineVariant: "#2E3B52",
  error: "#FF8989",
  errorContainer: "#5B1E24",
  onErrorContainer: "#FFDAD9",
  successContainer: "#163D2C",
  onSuccessContainer: "#A8EBC9",
  scrim: "rgba(0, 0, 0, 0.65)",
  ripple: "rgba(134, 165, 255, 0.20)",
  glassFill: "rgba(20, 28, 44, 0.86)",
};
