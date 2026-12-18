import React from "react";

import { StyleSheet, View } from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { useTheme } from "../../context/ThemeContext";
import AppText from "../common/AppText";
import Button from "./Button";

type EmptyStateProps = {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
};

export default function EmptyState({
  icon = "journal-outline",
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const { colors, radius, spacing } = useTheme();

  return (
    <View style={[styles.container, { padding: spacing.gutterXl }]}>
      <View
        style={[
          styles.badge,
          {
            backgroundColor: colors.secondaryContainer,
            borderRadius: radius.full,
          },
        ]}
      >
        <Ionicons name={icon} size={32} color={colors.onSecondaryContainer} />
      </View>

      <AppText variant="headlineMd" style={styles.textCenter}>
        {title}
      </AppText>

      <AppText
        variant="bodyMd"
        color={colors.onSurfaceVariant}
        style={[styles.textCenter, styles.desc]}
      >
        {description}
      </AppText>

      {actionLabel && onAction ? (
        <Button
          title={actionLabel}
          variant="secondary"
          onPress={onAction}
          style={styles.cta}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  badge: {
    width: 64,
    height: 64,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  textCenter: {
    textAlign: "center",
  },
  desc: {
    maxWidth: 280,
  },
  cta: {
    marginTop: 8,
  },
});
