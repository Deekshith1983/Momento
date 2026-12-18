import type { TextStyle } from "react-native";

export const fontFamilies = {
  displaySemibold: "BricolageGrotesque_600SemiBold",
  displayBold: "BricolageGrotesque_700Bold",
  sansRegular: "PublicSans_400Regular",
  sansSemibold: "PublicSans_600SemiBold",
  monoRegular: "SpaceMono_400Regular",
  monoBold: "SpaceMono_700Bold",
} as const;

export type TypographyVariant =
  | "displayMd"
  | "displayMdMobile"
  | "headlineLg"
  | "headlineMd"
  | "titleMd"
  | "bodyMd"
  | "bodySm"
  | "labelLg"
  | "labelSm"
  | "monoSm";

export const typography: Record<TypographyVariant, TextStyle> = {
  displayMd: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 36,
    lineHeight: 44,
    letterSpacing: -0.5,
  },
  displayMdMobile: {
    fontFamily: fontFamilies.displayBold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.25,
  },
  headlineLg: {
    fontFamily: fontFamilies.displaySemibold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.2,
  },
  headlineMd: {
    fontFamily: fontFamilies.displaySemibold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.1,
  },
  titleMd: {
    fontFamily: fontFamilies.sansSemibold,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: 0,
  },
  bodyMd: {
    fontFamily: fontFamilies.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  bodySm: {
    fontFamily: fontFamilies.sansRegular,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
  },
  labelLg: {
    fontFamily: fontFamilies.sansSemibold,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  labelSm: {
    fontFamily: fontFamilies.sansSemibold,
    fontSize: 12,
    lineHeight: 14,
    letterSpacing: 0.4,
  },
  monoSm: {
    fontFamily: fontFamilies.monoRegular,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
    fontVariant: ["tabular-nums"],
  },
};
