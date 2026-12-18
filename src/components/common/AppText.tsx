import React, { ReactNode } from "react";

import { StyleProp, StyleSheet, Text, TextStyle } from "react-native";

import { useTheme } from "../../context/ThemeContext";

type AppTextProps = {
  children: ReactNode;
  variant?: "title" | "subtitle" | "body" | "caption";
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
      numberOfLines={numberOfLines}
      style={[
        styles.text,
        styles[variant],
        { color: color ?? theme.text },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: {
    fontFamily: "System",
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
  },
  subtitle: {
    fontSize: 19,
    fontWeight: "600",
  },
  body: {
    fontSize: 15,
    lineHeight: 23,
  },
  caption: {
    fontSize: 12,
  },
});
