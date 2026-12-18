import React from "react";

import { Modal, Pressable, StyleSheet, View } from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { useTheme } from "../../context/ThemeContext";
import AppText from "../common/AppText";
import Button from "./Button";

type DialogProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function Dialog({
  visible,
  title,
  message,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  destructive = true,
  icon = "trash-outline",
  onConfirm,
  onCancel,
}: DialogProps) {
  const { colors, radius, shadows, spacing } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <Pressable
        style={[
          styles.scrim,
          {
            backgroundColor: colors.scrim,
            paddingHorizontal: spacing.gutterXl,
          },
        ]}
        onPress={onCancel}
      >
        <Pressable
          style={[
            styles.dialog,
            shadows.xl,
            {
              backgroundColor: colors.surfaceContainerHigh,
              borderColor: colors.outlineVariant,
              borderRadius: radius.lg,
              padding: spacing.gutterXl,
              gap: spacing.gutterMd,
            },
          ]}
          onPress={() => undefined}
        >
          <View
            style={[
              styles.iconBadge,
              {
                backgroundColor: destructive
                  ? colors.errorContainer
                  : colors.secondaryContainer,
                borderRadius: radius.full,
              },
            ]}
          >
            <Ionicons
              name={icon}
              size={24}
              color={
                destructive
                  ? colors.onErrorContainer
                  : colors.onSecondaryContainer
              }
            />
          </View>

          <View style={[styles.copy, { gap: spacing.gutterSm }]}>
            <AppText variant="headlineMd" style={styles.centered}>
              {title}
            </AppText>

            <AppText
              variant="bodyMd"
              color={colors.onSurfaceVariant}
              style={styles.centered}
            >
              {message}
            </AppText>
          </View>

          <View style={[styles.actions, { gap: spacing.gutterSm }]}>
            <Button
              title={cancelLabel}
              variant="outline"
              onPress={onCancel}
              style={styles.actionBtn}
            />

            <Pressable
              onPress={onConfirm}
              accessibilityRole="button"
              accessibilityLabel={confirmLabel}
              android_ripple={{ color: colors.ripple }}
              style={({ pressed }) => [
                styles.confirmBtn,
                {
                  borderRadius: radius.default,
                  backgroundColor: destructive ? colors.error : colors.primary,
                  opacity: pressed ? 0.9 : 1,
                },
              ]}
            >
              <AppText
                variant="labelLg"
                color={destructive ? colors.onError : colors.onPrimary}
              >
                {confirmLabel}
              </AppText>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  dialog: {
    width: "100%",
    maxWidth: 360,
    borderWidth: 1,
  },
  iconBadge: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  copy: {
    alignItems: "center",
  },
  centered: {
    textAlign: "center",
  },
  actions: {
    flexDirection: "row",
    marginTop: 8,
  },
  actionBtn: {
    flex: 1,
  },
  confirmBtn: {
    flex: 1,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
});
