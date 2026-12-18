// Compatibility re-exports backed by the Fieldbook M3 theme tokens.
import { radius, shadows } from "../theme";

export {
  darkColors as darkTheme,
  lightColors as lightTheme,
  fontFamilies,
  motion,
  spacing as SPACING,
  typography,
  type ThemeColors,
  type ThemeMode,
  type ThemePreference,
} from "../theme";

export const RADIUS = {
  ...radius,
  pill: radius.full,
} as const;

export const SHADOWS = {
  ...shadows,
  soft: shadows.sm,
  floating: shadows.lg,
} as const;

export const FONT_FAMILY = {
  regular: "PublicSans_400Regular",
  medium: "PublicSans_400Regular",
  semibold: "PublicSans_600SemiBold",
  bold: "BricolageGrotesque_700Bold",
} as const;
