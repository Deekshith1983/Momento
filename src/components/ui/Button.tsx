import React from "react";

import {
  Pressable,
  StyleProp,
  StyleSheet,
  TextStyle,
  View,
  ViewStyle,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { useTheme } from "../../context/ThemeContext";
import { triggerImpactHaptic } from "../../services/haptics";
import AppText from "../common/AppText";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "destructive"
  | "icon"
  | "text";

type ButtonProps = {
  title?: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
};

export default function Button({
  title,
  onPress,
  variant = "primary",
  disabled = false,
  icon,
  accessibilityLabel,
  style,
  textStyle,
}: ButtonProps) {
  const { colors, radius, spacing } = useTheme();

  if (variant === "icon") {
    return (
      <Pressable
        onPress={() => {
          void triggerImpactHaptic("light");
          onPress();
        }}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || title || "Button"}
        accessibilityState={{ disabled }}
        android_ripple={{ color: colors.ripple, borderless: true }}
        style={({ pressed }) => [
          styles.iconButton,
          {
            borderRadius: radius.full,
            backgroundColor: colors.surfaceContainerLow,
            borderColor: colors.outlineVariant,
            opacity: disabled ? 0.5 : pressed ? 0.84 : 1,
          },
          style,
        ]}
      >
        {icon ? (
          <Ionicons name={icon} size={20} color={colors.onSurface} />
        ) : null}
      </Pressable>
    );
  }

  const backgroundColor =
    variant === "primary"
      ? colors.primary
      : variant === "secondary"
        ? colors.secondaryContainer
        : variant === "destructive"
          ? colors.errorContainer
          : variant === "outline"
            ? colors.surfaceContainerLowest
            : "transparent";

  const textColor =
    variant === "primary"
      ? colors.onPrimary
      : variant === "secondary"
        ? colors.onSecondaryContainer
        : variant === "destructive"
          ? colors.onErrorContainer
          : variant === "outline"
            ? colors.onSurface
            : colors.primary;

  const borderColor =
    variant === "secondary" ||
    variant === "outline" ||
    variant === "destructive"
      ? colors.outlineVariant
      : "transparent";

  return (
    <View style={[styles.wrapper, { borderRadius: radius.default }, style]}>
      <Pressable
        onPress={() => {
          void triggerImpactHaptic("light");
          onPress();
        }}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || title}
        accessibilityState={{ disabled }}
        android_ripple={{ color: colors.ripple }}
        style={({ pressed }) => [
          styles.button,
          {
            backgroundColor,
            borderColor,
            borderWidth: borderColor === "transparent" ? 0 : 1,
            borderRadius: radius.default,
            paddingHorizontal: spacing.gutterXl,
            paddingVertical: spacing.gutterMd,
            opacity: disabled ? 0.5 : pressed ? 0.88 : 1,
            transform: [{ scale: pressed && !disabled ? 0.98 : 1 }],
          },
        ]}
      >
        {icon ? <Ionicons name={icon} size={18} color={textColor} /> : null}
        {title ? (
          <AppText variant="labelLg" color={textColor} style={textStyle}>
            {title}
          </AppText>
        ) : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    overflow: "hidden",
  },
  button: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  iconButton: {
    width: 48,
    height: 48,
    minHeight: 48,
    minWidth: 48,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
