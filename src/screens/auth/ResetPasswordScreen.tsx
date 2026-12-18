import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import AppText from "../../components/common/AppText";
import ScreenContainer from "../../components/common/ScreenContainer";
import { Button, TextField } from "../../components/ui";
import { useTheme } from "../../context/ThemeContext";
import type { RootStackParamList } from "../../navigation/navigationTypes";

type Props = NativeStackScreenProps<RootStackParamList, "ResetPassword">;

export default function ResetPasswordScreen({ navigation }: Props) {
  const { colors, isDark, radius, spacing, toggleTheme } = useTheme();

  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [isDone, setIsDone] = useState(false);

  function handleReset() {
    if (!token.trim()) {
      setError("Enter your 6-digit recovery token.");
      return;
    }

    if (newPassword.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError("");
    setIsDone(true);
  }

  return (
    <ScreenContainer
      edges={["top", "bottom", "left", "right"]}
      style={styles.screen}
    >
      <View
        style={[
          styles.topBar,
          {
            paddingHorizontal: spacing.pageMargin,
            paddingTop: spacing.gutterMd,
            paddingBottom: spacing.gutterSm,
          },
        ]}
      >
        <Button
          variant="icon"
          icon="arrow-back"
          accessibilityLabel="Back to recovery"
          onPress={() => navigation.goBack()}
        />

        <Button
          variant="icon"
          icon={isDark ? "sunny-outline" : "moon-outline"}
          accessibilityLabel="Toggle dark theme"
          onPress={toggleTheme}
        />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              paddingHorizontal: spacing.pageMargin,
              paddingVertical: spacing.gutterLg,
              gap: spacing.gutterXl,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={{ gap: spacing.gutterXs }}>
            <AppText variant="displayMdMobile">Set new password</AppText>
            <AppText variant="bodyMd" color={colors.onSurfaceVariant}>
              Verify your recovery token and choose a new password for your
              Memory Map account.
            </AppText>
          </View>

          <View style={{ gap: spacing.gutterLg }}>
            <TextField
              label="Recovery token"
              value={token}
              onChangeText={setToken}
              placeholder="Enter 6-digit token"
              mono
              autoCapitalize="characters"
              autoCorrect={false}
            />

            <TextField
              label="New password"
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="At least 8 characters"
              secureTextEntry={!showNew}
              trailingIcon={showNew ? "eye-off-outline" : "eye-outline"}
              trailingIconLabel={showNew ? "Hide new password" : "Show new password"}
              onPressTrailingIcon={() => setShowNew((prev) => !prev)}
            />

            <TextField
              label="Confirm new password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter new password"
              secureTextEntry={!showConfirm}
              trailingIcon={showConfirm ? "eye-off-outline" : "eye-outline"}
              trailingIconLabel={
                showConfirm ? "Hide confirm password" : "Show confirm password"
              }
              onPressTrailingIcon={() => setShowConfirm((prev) => !prev)}
              error={error}
            />

            <Button title="Update password" onPress={handleReset} />
          </View>

          {isDone ? (
            <View
              style={[
                styles.doneBox,
                {
                  backgroundColor: colors.secondaryContainer,
                  borderColor: colors.secondary,
                  borderRadius: radius.default,
                  padding: spacing.gutterLg,
                },
              ]}
            >
              <AppText variant="bodyMd" color={colors.onSecondaryContainer}>
                Password updated
              </AppText>

              <Pressable
                onPress={() => navigation.navigate("Login")}
                accessibilityRole="button"
                style={styles.signInLink}
              >
                <AppText
                  variant="labelLg"
                  color={colors.onSecondaryContainer}
                  style={styles.underline}
                >
                  Sign in
                </AppText>
              </Pressable>
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: 0,
  },
  flex: {
    flex: 1,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  content: {
    flexGrow: 1,
  },
  doneBox: {
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  signInLink: {
    minHeight: 48,
    paddingHorizontal: 8,
    justifyContent: "center",
  },
  underline: {
    textDecorationLine: "underline",
  },
});
