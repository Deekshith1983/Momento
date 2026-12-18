import React from "react";

import { Pressable, StyleProp, StyleSheet, ViewStyle } from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { RADIUS, SHADOWS } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import { triggerImpactHaptic } from "../../services/haptics";
import BlurSurface from "./BlurSurface";
import AppText from "./AppText";

type FloatingButtonProps = {
  icon: keyof typeof Ionicons.glyphMap;
  label?: string;
  accessibilityLabel: string;
  active?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

export default function FloatingButton({
  icon,
  label,
  accessibilityLabel,
  active = false,
  onPress,
  style,
}: FloatingButtonProps) {
  const { theme } = useTheme();

  return (
    <BlurSurface
      intensity={70}
      style={[
        styles.wrapper,
        SHADOWS.floating,
        active && {
          backgroundColor: theme.primaryContainer,
          borderColor: theme.primary,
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
        accessibilityLabel={accessibilityLabel}
        android_ripple={{ color: theme.ripple }}
        style={({ pressed }) => [
          styles.pressable,
          label ? styles.withLabel : styles.iconOnly,
          { opacity: pressed ? 0.85 : 1 },
        ]}
      >
        <Ionicons
          name={icon}
          size={22}
          color={active ? theme.onPrimaryContainer : theme.onSurface}
        />

        {label ? (
          <AppText
            variant="labelLarge"
            color={active ? theme.onPrimaryContainer : theme.onSurface}
          >
            {label}
          </AppText>
        ) : null}
      </Pressable>
    </BlurSurface>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: RADIUS.pill,
  },
  pressable: {
    minHeight: 48,
    minWidth: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  iconOnly: {
    width: 48,
    height: 48,
  },
  withLabel: {
    paddingHorizontal: 16,
    height: 48,
  },
});
