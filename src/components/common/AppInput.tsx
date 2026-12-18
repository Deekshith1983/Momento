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
import AppText from "./AppText";

type AppInputProps = TextInputProps & {
  label?: string;
  error?: string;
  helperText?: string;
  leadingIcon?: keyof typeof Ionicons.glyphMap;
  trailingIcon?: keyof typeof Ionicons.glyphMap;
  trailingIconLabel?: string;
  onPressTrailingIcon?: () => void;
  containerStyle?: StyleProp<ViewStyle>;
};

export default function AppInput({
  label,
  error,
  helperText,
  leadingIcon,
  trailingIcon,
  trailingIconLabel,
  onPressTrailingIcon,
  containerStyle,
  style,
  onFocus,
  onBlur,
  ...inputProps
}: AppInputProps) {
  const { theme } = useTheme();
  const [isFocused, setIsFocused] = useState(false);

  const borderColor = error
    ? theme.error
    : isFocused
      ? theme.primary
      : theme.outline;

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <AppText variant="labelLarge" color={theme.onSurface}>
          {label}
        </AppText>
      ) : null}

      <View
        style={[
          styles.inputRow,
          {
            backgroundColor: theme.surfaceContainerLowest,
            borderColor,
            borderWidth: isFocused || error ? 1.5 : 1,
          },
        ]}
      >
        {leadingIcon ? (
          <Ionicons
            name={leadingIcon}
            size={20}
            color={isFocused ? theme.primary : theme.onSurfaceVariant}
            style={styles.leadingIcon}
          />
        ) : null}

        <TextInput
          {...inputProps}
          placeholderTextColor={theme.onSurfaceVariant}
          onFocus={(event) => {
            setIsFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            onBlur?.(event);
          }}
          style={[
            styles.input,
            {
              color: theme.onSurface,
            },
            style,
          ]}
        />

        {trailingIcon && onPressTrailingIcon ? (
          <Pressable
            onPress={onPressTrailingIcon}
            accessibilityRole="button"
            accessibilityLabel={trailingIconLabel || "Input action"}
            android_ripple={{ color: theme.ripple, borderless: true }}
            style={styles.trailingButton}
          >
            <Ionicons
              name={trailingIcon}
              size={20}
              color={theme.onSurfaceVariant}
            />
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <AppText variant="caption" color={theme.error}>
          {error}
        </AppText>
      ) : helperText ? (
        <AppText variant="caption" color={theme.onSurfaceVariant}>
          {helperText}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  inputRow: {
    minHeight: 50,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
  },
  leadingIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 12,
  },
  trailingButton: {
    width: 48,
    height: 48,
    marginRight: -10,
    alignItems: "center",
    justifyContent: "center",
  },
});
