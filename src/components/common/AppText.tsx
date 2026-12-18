import React, { ReactNode } from "react";

import { StyleProp, Text, TextStyle } from "react-native";

import { useTheme } from "../../context/ThemeContext";
import type { TypographyVariant } from "../../theme";

export type AppTextVariant =
  | TypographyVariant
  | "title"
  | "subtitle"
  | "body"
  | "caption"
  | "headlineMedium"
  | "titleLarge"
  | "titleMedium"
  | "bodyLarge"
  | "bodyMedium"
  | "labelLarge"
  | "labelMedium";

type AppTextProps = {
  children: ReactNode;
  variant?: AppTextVariant;
  color?: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
};

const ALIAS_MAP: Record<string, TypographyVariant> = {
  title: "displayMdMobile",
  subtitle: "headlineMd",
  body: "bodyMd",
  caption: "bodySm",
  headlineMedium: "displayMdMobile",
  titleLarge: "headlineLg",
  titleMedium: "titleMd",
  bodyLarge: "bodyMd",
  bodyMedium: "bodyMd",
  labelLarge: "labelLg",
  labelMedium: "labelSm",
};

export default function AppText({
  children,
  variant = "bodyMd",
  color,
  style,
  numberOfLines,
}: AppTextProps) {
  const { colors, typography } = useTheme();
  const resolvedVariant =
    ALIAS_MAP[variant] ?? (variant as TypographyVariant);
  const tokenStyle = typography[resolvedVariant] ?? typography.bodyMd;

  return (
    <Text
      allowFontScaling
      numberOfLines={numberOfLines}
      style={[tokenStyle, { color: color ?? colors.onSurface }, style]}
    >
      {children}
    </Text>
  );
}
