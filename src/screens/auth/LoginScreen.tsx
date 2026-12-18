import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";

import AppText from "../../components/common/AppText";
import ScreenContainer from "../../components/common/ScreenContainer";
import { Button, TextField } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import type { RootStackParamList } from "../../navigation/navigationTypes";

type Props = NativeStackScreenProps<RootStackParamList, "Login">;

export default function LoginScreen({ navigation }: Props) {
  const { colors, isDark, radius, spacing, toggleTheme } = useTheme();
  const { login, authNotice, clearAuthNotice } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin() {
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password) {
      setError("Please enter both your email and password.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    try {
      setIsSubmitting(true);
      setError("");
      clearAuthNotice();

      await login(trimmedEmail, password);
      navigation.goBack();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to log in right now.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ScreenContainer
      edges={["top", "bottom", "left", "right"]}
      style={styles.screen}
    >
      {/* Auth Top Bar */}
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
        <View style={[styles.brandRow, { gap: spacing.gutterSm }]}>
          <View
            style={[
              styles.brandMark,
              {
                backgroundColor: colors.primary,
                borderRadius: radius.sm,
              },
            ]}
          >
            <Ionicons name="compass" size={20} color={colors.onPrimary} />
          </View>
          <AppText variant="titleMd">Memory Map</AppText>
        </View>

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
              paddingVertical: spacing.gutterXl,
              gap: spacing.gutterXl,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={{ gap: spacing.gutterXs }}>
            <AppText variant="displayMdMobile">Welcome back</AppText>
            <AppText variant="bodyMd" color={colors.onSurfaceVariant}>
              Sign in to sync your encrypted memories across devices.
            </AppText>
          </View>

          {authNotice ? (
            <View
              style={[
                styles.noticeBox,
                {
                  backgroundColor: colors.errorContainer,
                  borderColor: colors.error,
                  borderRadius: radius.default,
                  padding: spacing.gutterMd,
                },
              ]}
            >
              <AppText variant="bodyMd" color={colors.onErrorContainer}>
                {authNotice}
              </AppText>
            </View>
          ) : null}

          <View style={{ gap: spacing.gutterLg }}>
            <TextField
              label="Email address"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
            />

            <View style={{ gap: spacing.gutterXs }}>
              <TextField
                label="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                secureTextEntry={!showPassword}
                trailingIcon={showPassword ? "eye-off-outline" : "eye-outline"}
                trailingIconLabel={
                  showPassword ? "Hide password" : "Show password"
                }
                onPressTrailingIcon={() => setShowPassword((prev) => !prev)}
              />

              <View style={styles.forgotRow}>
                <Pressable
                  onPress={() => navigation.navigate("ForgotPassword")}
                  accessibilityRole="button"
                  accessibilityLabel="Forgot password"
                  style={styles.forgotLink}
                >
                  <AppText variant="labelSm" color={colors.primary}>
                    Forgot password?
                  </AppText>
                </Pressable>
              </View>
            </View>

            {error ? (
              <AppText variant="bodySm" color={colors.error}>
                {error}
              </AppText>
            ) : null}

            <Button
              title={isSubmitting ? "Signing in..." : "Sign in"}
              onPress={() => void handleLogin()}
              disabled={isSubmitting}
            />

            {isSubmitting ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : null}
          </View>

          {/* Offline-First Notice */}
          <View
            style={[
              styles.offlineBanner,
              {
                backgroundColor: colors.surfaceContainerLow,
                borderColor: colors.outlineVariant,
                borderRadius: radius.default,
                padding: spacing.gutterMd,
                gap: spacing.gutterSm,
              },
            ]}
          >
            <Ionicons
              name="shield-checkmark-outline"
              size={20}
              color={colors.secondary}
            />
            <AppText
              variant="bodySm"
              color={colors.onSurfaceVariant}
              style={styles.offlineText}
            >
              Memories stay stored locally in SQLite even without an internet
              connection.
            </AppText>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom Switch to Register */}
      <View
        style={[
          styles.footer,
          {
            paddingHorizontal: spacing.pageMargin,
            paddingBottom: spacing.gutterXl,
            paddingTop: spacing.gutterMd,
            gap: spacing.gutterXs,
          },
        ]}
      >
        <AppText variant="bodyMd" color={colors.onSurfaceVariant}>
          New to Memory Map?
        </AppText>
        <Pressable
          onPress={() => navigation.replace("Register")}
          disabled={isSubmitting}
          accessibilityRole="button"
          style={styles.footerLink}
        >
          <AppText variant="labelLg" color={colors.primary}>
            Create account
          </AppText>
        </Pressable>
      </View>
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
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  brandMark: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
  },
  noticeBox: {
    borderWidth: 1,
  },
  forgotRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  forgotLink: {
    minHeight: 48,
    paddingHorizontal: 4,
    justifyContent: "center",
  },
  offlineBanner: {
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  offlineText: {
    flex: 1,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  footerLink: {
    minHeight: 48,
    paddingHorizontal: 8,
    justifyContent: "center",
  },
});
