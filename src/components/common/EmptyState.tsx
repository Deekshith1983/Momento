import React from "react";

import { StyleSheet, View } from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { useTheme } from "../../context/ThemeContext";
import AppButton from "./AppButton";
import AppText from "./AppText";

type EmptyStateProps = {
  icon: keyof typeof Ionicons.glyphMap;
  accentIcon?: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
};

export default function EmptyState({
  icon,
  accentIcon = "sparkles-outline",
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.illustrationCircle,
          { backgroundColor: theme.primaryContainer },
        ]}
      >
        <Ionicons name={icon} size={42} color={theme.onPrimaryContainer} />

        <View
          style={[
            styles.accentBadge,
            {
              backgroundColor: theme.surface,
              borderColor: theme.outlineVariant,
            },
          ]}
        >
          <Ionicons name={accentIcon} size={16} color={theme.primary} />
        </View>
      </View>

      <AppText variant="titleLarge" style={styles.title}>
        {title}
      </AppText>

      <AppText
        variant="bodyMedium"
        color={theme.onSurfaceVariant}
        style={styles.description}
      >
        {description}
      </AppText>

      {actionLabel && onAction ? (
        <AppButton
          title={actionLabel}
          variant="tonal"
          onPress={onAction}
          style={styles.action}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    paddingVertical: 40,
    gap: 10,
  },
  illustrationCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
    position: "relative",
  },
  accentBadge: {
    position: "absolute",
    right: -2,
    bottom: 2,
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    textAlign: "center",
  },
  description: {
    textAlign: "center",
    maxWidth: 300,
  },
  action: {
    marginTop: 8,
  },
});
