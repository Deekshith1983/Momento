import React from "react";

import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { useTheme } from "../../context/ThemeContext";
import { triggerImpactHaptic } from "../../services/haptics";
import AppText from "../common/AppText";

type FABProps = {
  label?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  accessibilityLabel?: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

export default function FAB({
  label = "Add memory",
  icon = "camera-outline",
  accessibilityLabel,
  onPress,
  style,
}: FABProps) {
  const { colors, radius, shadows, spacing } = useTheme();

  return (
    <View
      style={[
        styles.wrapper,
        shadows.md,
        {
          borderRadius: radius.lg,
          backgroundColor: colors.primaryContainer,
        },
        style,
      ]}
    >
      <Pressable
        onPress={() => {
          void triggerImpactHaptic("light");
          onPress();
        }}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || label}
        android_ripple={{ color: colors.ripple }}
        style={({ pressed }) => [
          styles.pressable,
          {
            paddingHorizontal: label ? spacing.gutterLg : 0,
            paddingVertical: spacing.gutterMd,
            opacity: pressed ? 0.92 : 1,
            transform: [{ scale: pressed ? 0.98 : 1 }],
          },
        ]}
      >
        <Ionicons name={icon} size={20} color={colors.onPrimaryContainer} />
        {label ? (
          <AppText variant="labelLg" color={colors.onPrimaryContainer}>
            {label}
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
  pressable: {
    minHeight: 48,
    minWidth: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
});
