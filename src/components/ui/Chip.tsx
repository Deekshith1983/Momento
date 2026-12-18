import React from "react";

import { Pressable, StyleProp, StyleSheet, ViewStyle } from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { useTheme } from "../../context/ThemeContext";
import { triggerSelectionHaptic } from "../../services/haptics";
import AppText from "../common/AppText";

type ChipProps = {
  label: string;
  selected?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

export default function Chip({
  label,
  selected = false,
  icon,
  iconColor,
  onPress,
  style,
}: ChipProps) {
  const { colors, radius, spacing } = useTheme();

  const backgroundColor = selected
    ? colors.secondaryContainer
    : colors.surfaceContainerLow;
  const textColor = selected ? colors.onSecondaryContainer : colors.onSurface;
  const borderColor = selected ? colors.secondary : colors.outlineVariant;

  return (
    <Pressable
      onPress={() => {
        void triggerSelectionHaptic();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      android_ripple={{ color: colors.ripple }}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor,
          borderColor,
          borderRadius: radius.full,
          paddingHorizontal: spacing.gutterLg,
          paddingVertical: spacing.gutterSm,
          opacity: pressed ? 0.88 : 1,
        },
        style,
      ]}
    >
      {selected ? (
        <Ionicons name="checkmark" size={16} color={textColor} />
      ) : icon ? (
        <Ionicons name={icon} size={16} color={iconColor ?? colors.primary} />
      ) : null}

      <AppText variant="labelSm" color={textColor}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 48,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
});
