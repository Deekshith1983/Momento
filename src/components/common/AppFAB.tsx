import React from "react";

import { Platform, Pressable, StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { useTheme } from "../../context/ThemeContext";
import AppText from "./AppText";

type AppFABProps = {
  icon: keyof typeof Ionicons.glyphMap;
  label?: string;
  accessibilityLabel: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

export default function AppFAB({
  icon,
  label,
  accessibilityLabel,
  onPress,
  style,
}: AppFABProps) {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.primaryContainer },
        style,
      ]}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        android_ripple={{ color: theme.ripple }}
        style={({ pressed }) => [
          styles.pressable,
          label ? styles.extended : styles.compact,
          { opacity: pressed ? 0.88 : 1 },
        ]}
      >
        <Ionicons name={icon} size={24} color={theme.onPrimaryContainer} />

        {label ? (
          <AppText variant="labelLarge" color={theme.onPrimaryContainer}>
            {label}
          </AppText>
        ) : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    overflow: "hidden",
    ...Platform.select({
      android: {
        elevation: 6,
      },
      ios: {
        shadowColor: "#000000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.16,
        shadowRadius: 8,
      },
    }),
  },
  pressable: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  compact: {
    width: 56,
    height: 56,
  },
  extended: {
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
});
