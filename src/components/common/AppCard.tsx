import React, { ReactNode } from "react";

import { Platform, StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import { useTheme } from "../../context/ThemeContext";

type AppCardProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: "elevated" | "outlined" | "filled";
};

export default function AppCard({
  children,
  style,
  variant = "elevated",
}: AppCardProps) {
  const { theme } = useTheme();

  const backgroundColor =
    variant === "filled"
      ? theme.surfaceContainer
      : variant === "outlined"
        ? theme.surface
        : theme.surfaceContainerLow;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor,
          borderColor: theme.outlineVariant,
        },
        variant === "elevated" && styles.elevated,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  elevated: {
    ...Platform.select({
      android: {
        elevation: 2,
      },
      ios: {
        shadowColor: "#000000",
        shadowOffset: {
          width: 0,
          height: 2,
        },
        shadowOpacity: 0.08,
        shadowRadius: 6,
      },
    }),
  },
});
