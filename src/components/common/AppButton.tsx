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
import AppText from "./AppText";

type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "filled"
  | "tonal"
  | "outlined"
  | "text"
  | "danger";

type AppButtonProps = {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
};

export default function AppButton({
  title,
  onPress,
  variant = "primary",
  disabled = false,
  icon,
  style,
  textStyle,
}: AppButtonProps) {
  const { theme } = useTheme();

  const normalized =
    variant === "primary"
      ? "filled"
      : variant === "secondary"
        ? "tonal"
        : variant === "outline"
          ? "outlined"
          : variant;

  const backgroundColor =
    normalized === "filled"
      ? theme.primary
      : normalized === "tonal"
        ? theme.primaryContainer
        : normalized === "danger"
          ? theme.errorContainer
          : "transparent";

  const textColor =
    normalized === "filled"
      ? theme.onPrimary
      : normalized === "tonal"
        ? theme.onPrimaryContainer
        : normalized === "danger"
          ? theme.onErrorContainer
          : theme.primary;

  const borderColor =
    normalized === "outlined"
      ? theme.outline
      : normalized === "danger"
        ? theme.error
        : "transparent";

  return (
    <View style={[styles.wrapper, style]}>
      <Pressable
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ disabled }}
        android_ripple={{ color: theme.ripple }}
        style={({ pressed }) => [
          styles.button,
          {
            backgroundColor,
            borderColor,
            borderWidth: normalized === "outlined" ? 1 : 0,
            opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
          },
        ]}
      >
        {icon ? (
          <Ionicons
            name={icon}
            size={18}
            color={textColor}
            style={styles.icon}
          />
        ) : null}

        <AppText
          variant="labelLarge"
          color={textColor}
          style={[styles.buttonText, textStyle]}
        >
          {title}
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: 24,
    overflow: "hidden",
  },
  button: {
    minHeight: 48,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  icon: {
    marginRight: 2,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: "600",
  },
});
