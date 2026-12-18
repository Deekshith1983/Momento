import React from "react";

import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { RADIUS } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import { triggerSelectionHaptic } from "../../services/haptics";
import AppText from "./AppText";

type ChipProps = {
  label: string;
  selected?: boolean;
  dotColor?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

export default function Chip({
  label,
  selected = false,
  dotColor,
  icon,
  onPress,
  style,
}: ChipProps) {
  const { theme } = useTheme();

  const backgroundColor = selected
    ? dotColor || theme.primary
    : theme.surfaceContainerLow;

  const textColor = selected
    ? dotColor
      ? "#FFFFFF"
      : theme.onPrimary
    : theme.onSurface;

  const borderColor = selected
    ? dotColor || theme.primary
    : theme.outlineVariant;

  return (
    <Pressable
      onPress={() => {
        void triggerSelectionHaptic();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      android_ripple={{ color: theme.ripple }}
      hitSlop={4}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor,
          borderColor,
          opacity: pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {dotColor ? (
        <View
          style={[
            styles.dot,
            { backgroundColor: selected ? "#FFFFFF" : dotColor },
          ]}
        />
      ) : null}

      {icon ? (
        <Ionicons name={icon} size={15} color={textColor} />
      ) : null}

      <AppText variant="labelMedium" color={textColor}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 40,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
