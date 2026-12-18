import React, { ReactNode } from "react";

import { StyleProp, StyleSheet, Text, TextStyle } from "react-native";

import { FONT_FAMILY } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";

export type AppTextVariant =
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

export default function AppText({
  children,
  variant = "body",
  color,
  style,
  numberOfLines,
}: AppTextProps) {
  const { theme } = useTheme();

  return (
    <Text
      allowFontScaling
      numberOfLines={numberOfLines}
      style={[
        styles.text,
        styles[variant],
        { color: color ?? theme.onSurface },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: {
    fontFamily: FONT_FAMILY.regular,
  },
  title: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 28,
    lineHeight: 36,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: FONT_FAMILY.semibold,
    fontSize: 18,
    lineHeight: 24,
  },
  body: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 15,
    lineHeight: 22,
  },
  caption: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.15,
  },
  headlineMedium: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 28,
    lineHeight: 36,
    letterSpacing: -0.3,
  },
  titleLarge: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 22,
    lineHeight: 28,
  },
  titleMedium: {
    fontFamily: FONT_FAMILY.semibold,
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0.1,
  },
  bodyLarge: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 16,
    lineHeight: 24,
  },
  bodyMedium: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  labelLarge: {
    fontFamily: FONT_FAMILY.semibold,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  labelMedium: {
    fontFamily: FONT_FAMILY.semibold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
  },
});
