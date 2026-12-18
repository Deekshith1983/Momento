import React, { useState } from "react";

import {
  Pressable,
  StyleProp,
  StyleSheet,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { useTheme } from "../../context/ThemeContext";
import AppText from "../common/AppText";

type TextFieldProps = TextInputProps & {
  label?: string;
  helperText?: string;
  error?: string;
  variant?: "outlined" | "search";
  leadingIcon?: keyof typeof Ionicons.glyphMap;
  trailingIcon?: keyof typeof Ionicons.glyphMap;
  trailingIconLabel?: string;
  onPressTrailingIcon?: () => void;
  mono?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
};

export default function TextField({
  label,
  helperText,
  error,
  variant = "outlined",
  leadingIcon,
  trailingIcon,
  trailingIconLabel,
  onPressTrailingIcon,
  mono = false,
  containerStyle,
  style,
  onFocus,
  onBlur,
  ...inputProps
}: TextFieldProps) {
  const { colors, isDark, radius, shadows, typography } = useTheme();
  const [isFocused, setIsFocused] = useState(false);

  const isSearch = variant === "search";

  const backgroundColor = isSearch
    ? isDark
      ? colors.surfaceContainerHigh
      : colors.surfaceContainerHigh
    : isDark
      ? colors.surfaceContainerLow
      : colors.surfaceContainerLowest;

  const borderColor = error
    ? colors.error
    : isFocused
      ? colors.primary
      : colors.outlineVariant;

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <AppText variant="labelSm" color={colors.onSurfaceVariant}>
          {label}
        </AppText>
      ) : null}

      <View
        style={[
          styles.inputRow,
          isSearch ? shadows.sm : null,
          {
            backgroundColor,
            borderColor,
            borderWidth: isFocused || error ? 1.5 : 1,
            borderRadius: isSearch ? radius.full : radius.sm,
          },
        ]}
      >
        {leadingIcon ? (
          <Ionicons
            name={leadingIcon}
            size={20}
            color={isFocused ? colors.primary : colors.onSurfaceVariant}
            style={styles.leadingIcon}
          />
        ) : null}

        <TextInput
          {...inputProps}
          placeholderTextColor={colors.onSurfaceVariant}
          onFocus={(event) => {
            setIsFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            onBlur?.(event);
          }}
          style={[
            mono ? typography.monoSm : typography.bodyMd,
            styles.input,
            { color: colors.onSurface },
            style,
          ]}
        />

        {trailingIcon && onPressTrailingIcon ? (
          <Pressable
            onPress={onPressTrailingIcon}
            accessibilityRole="button"
            accessibilityLabel={trailingIconLabel || "Action"}
            android_ripple={{ color: colors.ripple, borderless: true }}
            style={styles.trailingButton}
          >
            <Ionicons
              name={trailingIcon}
              size={20}
              color={colors.onSurfaceVariant}
            />
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <AppText variant="bodySm" color={colors.error}>
          {error}
        </AppText>
      ) : helperText ? (
        <AppText variant="bodySm" color={colors.onSurfaceVariant}>
          {helperText}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 4,
  },
  inputRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
  },
  leadingIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    paddingVertical: 10,
  },
  trailingButton: {
    width: 48,
    height: 48,
    marginRight: -12,
    alignItems: "center",
    justifyContent: "center",
  },
});
