import React from "react";

import { ActivityIndicator, StyleSheet, View } from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { useTheme } from "../../context/ThemeContext";
import AppText from "../common/AppText";

type SyncBadgeProps = {
  state: "synced" | "pending" | "offline" | "syncing" | "error";
  label?: string;
  compact?: boolean;
};

export default function SyncBadge({
  state,
  label,
  compact = false,
}: SyncBadgeProps) {
  const { colors } = useTheme();

  const iconName: keyof typeof Ionicons.glyphMap =
    state === "synced"
      ? "cloud-done-outline"
      : state === "pending"
        ? "cloud-upload-outline"
        : state === "error"
          ? "alert-circle-outline"
          : "cloud-offline-outline";

  const color =
    state === "synced"
      ? colors.secondary
      : state === "error"
        ? colors.error
        : state === "offline"
          ? colors.onSurfaceVariant
          : colors.primary;

  const defaultLabel =
    state === "synced"
      ? "SQLite · Synced"
      : state === "pending"
        ? "Saved offline · Pending"
        : state === "syncing"
          ? "Syncing..."
          : state === "error"
            ? "Sync error"
            : "Offline ready";

  return (
    <View style={styles.row}>
      {state === "syncing" ? (
        <ActivityIndicator size={13} color={color} />
      ) : (
        <Ionicons name={iconName} size={14} color={color} />
      )}
      {!compact ? (
        <AppText variant="monoSm" color={color} numberOfLines={1}>
          {label ?? defaultLabel}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
});
