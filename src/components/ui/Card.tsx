import React, { ReactNode } from "react";

import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import { useTheme } from "../../context/ThemeContext";

type CardVariant = "elevated" | "outlined" | "tinted" | "interactive";

type CardProps = {
  children: ReactNode;
  variant?: CardVariant;
  onPress?: () => void;
  onLongPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export default function Card({
  children,
  variant = "elevated",
  onPress,
  onLongPress,
  accessibilityLabel,
  style,
}: CardProps) {
  const { colors, isDark, radius, shadows } = useTheme();

  const backgroundColor =
    variant === "tinted"
      ? colors.surfaceContainerLow
      : isDark
        ? colors.surfaceContainerLow
        : colors.surfaceContainerLowest;

  const baseStyle: ViewStyle = {
    backgroundColor,
    borderColor: colors.outlineVariant,
    borderWidth: 1,
    borderRadius: radius.default,
    overflow: "hidden",
    ...(variant === "elevated" ? shadows.sm : {}),
  };

  if (onPress || onLongPress) {
    return (
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        android_ripple={{ color: colors.ripple }}
        style={({ pressed }) => [
          baseStyle,
          pressed && {
            backgroundColor: isDark
              ? colors.surfaceContainer
              : colors.surfaceContainerLow,
          },
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={[baseStyle, styles.container, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  container: {},
});
