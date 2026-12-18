import React from "react";

import { Modal, Pressable, StyleSheet, View } from "react-native";

import { useTheme } from "../../context/ThemeContext";
import AppText from "./AppText";

type AppDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function AppDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
  onCancel,
}: AppDialogProps) {
  const { theme } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <Pressable
        style={[styles.scrim, { backgroundColor: theme.scrim }]}
        onPress={onCancel}
      >
        <Pressable
          style={[
            styles.dialog,
            {
              backgroundColor: theme.surfaceContainerHigh,
              borderColor: theme.outlineVariant,
            },
          ]}
          onPress={() => undefined}
        >
          <AppText variant="titleLarge" color={theme.onSurface}>
            {title}
          </AppText>

          <AppText variant="bodyMedium" color={theme.onSurfaceVariant}>
            {message}
          </AppText>

          <View style={styles.actions}>
            <Pressable
              onPress={onCancel}
              accessibilityRole="button"
              accessibilityLabel={cancelLabel}
              android_ripple={{ color: theme.ripple }}
              style={styles.actionButton}
            >
              <AppText variant="labelLarge" color={theme.primary}>
                {cancelLabel}
              </AppText>
            </Pressable>

            <Pressable
              onPress={onConfirm}
              accessibilityRole="button"
              accessibilityLabel={confirmLabel}
              android_ripple={{ color: theme.ripple }}
              style={styles.actionButton}
            >
              <AppText
                variant="labelLarge"
                color={destructive ? theme.error : theme.primary}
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
    padding: 24,
  },
  dialog: {
    width: "100%",
    maxWidth: 380,
    borderRadius: 28,
    borderWidth: 1,
    padding: 24,
    gap: 12,
    elevation: 6,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
    marginTop: 8,
  },
  actionButton: {
    minHeight: 48,
    minWidth: 64,
    paddingHorizontal: 14,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
});
