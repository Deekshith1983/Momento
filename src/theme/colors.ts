export type ThemeMode = "light" | "dark";
export type ThemePreference = "system" | "light" | "dark";

export type ThemeColors = {
  // Official Memory Map — Fieldbook M3 color roles
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiary: string;
  onTertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;
  background: string;
  onBackground: string;
  surface: string;
  surfaceDim: string;
  surfaceBright: string;
  surfaceContainerLowest: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  surfaceContainerHighest: string;
  onSurface: string;
  surfaceVariant: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
  inverseSurface: string;
  inverseOnSurface: string;
  inversePrimary: string;

  // Compatibility & semantic helpers used by existing screens
  card: string;
  text: string;
  muted: string;
  border: string;
  success: string;
  danger: string;
  successContainer: string;
  onSuccessContainer: string;
  scrim: string;
  ripple: string;
  glassFill: string;
};

export const lightColors: ThemeColors = {
  primary: "#7D2B0B",
  onPrimary: "#FFFFFF",
  primaryContainer: "#9C4221",
  onPrimaryContainer: "#FFCCBC",
  secondary: "#45664E",
  onSecondary: "#FFFFFF",
  secondaryContainer: "#C4E9CB",
  onSecondaryContainer: "#2E4E37",
  tertiary: "#004D62",
  onTertiary: "#FFFFFF",
  tertiaryContainer: "#006681",
  onTertiaryContainer: "#9CE1FF",
  error: "#BA1A1A",
  onError: "#FFFFFF",
  errorContainer: "#FFDAD6",
  onErrorContainer: "#93000A",
  background: "#FCF9F4",
  onBackground: "#1C1C19",
  surface: "#FCF9F4",
  surfaceDim: "#DCDAD5",
  surfaceBright: "#FCF9F4",
  surfaceContainerLowest: "#FFFFFF",
  surfaceContainerLow: "#F6F3EE",
  surfaceContainer: "#F0EDE9",
  surfaceContainerHigh: "#EBE8E3",
  surfaceContainerHighest: "#E5E2DD",
  onSurface: "#1C1C19",
  surfaceVariant: "#F9DCD3",
  onSurfaceVariant: "#56423C",
  outline: "#89726B",
  outlineVariant: "#DCC1B8",
  inverseSurface: "#31302D",
  inverseOnSurface: "#F3F0EB",
  inversePrimary: "#FFB59C",

  card: "#FFFFFF",
  text: "#1C1C19",
  muted: "#56423C",
  border: "#DCC1B8",
  success: "#45664E",
  danger: "#BA1A1A",
  successContainer: "#C4E9CB",
  onSuccessContainer: "#2E4E37",
  scrim: "rgba(49, 48, 45, 0.60)",
  ripple: "rgba(125, 43, 11, 0.14)",
  glassFill: "rgba(252, 249, 244, 0.90)",
};

export const darkColors: ThemeColors = {
  primary: "#FFB59C",
  onPrimary: "#5C1900",
  primaryContainer: "#9C4221",
  onPrimaryContainer: "#FFCCBC",
  secondary: "#ABCFB2",
  onSecondary: "#173722",
  secondaryContainer: "#2E4E37",
  onSecondaryContainer: "#C4E9CB",
  tertiary: "#87D0EF",
  onTertiary: "#003545",
  tertiaryContainer: "#006681",
  onTertiaryContainer: "#9CE1FF",
  error: "#FFB4AB",
  onError: "#690005",
  errorContainer: "#93000A",
  onErrorContainer: "#FFDAD6",
  background: "#131411",
  onBackground: "#E5E2DD",
  surface: "#131411",
  surfaceDim: "#131411",
  surfaceBright: "#393936",
  surfaceContainerLowest: "#0E0E0C",
  surfaceContainerLow: "#1C1C19",
  surfaceContainer: "#20201D",
  surfaceContainerHigh: "#2A2A27",
  surfaceContainerHighest: "#353532",
  onSurface: "#E5E2DD",
  surfaceVariant: "#56423C",
  onSurfaceVariant: "#DCC1B8",
  outline: "#A48B84",
  outlineVariant: "#56423C",
  inverseSurface: "#E5E2DD",
  inverseOnSurface: "#31302D",
  inversePrimary: "#9D4322",

  card: "#1C1C19",
  text: "#E5E2DD",
  muted: "#DCC1B8",
  border: "#56423C",
  success: "#ABCFB2",
  danger: "#FFB4AB",
  successContainer: "#2E4E37",
  onSuccessContainer: "#C4E9CB",
  scrim: "rgba(14, 14, 12, 0.75)",
  ripple: "rgba(255, 181, 156, 0.18)",
  glassFill: "rgba(28, 28, 25, 0.90)",
};
