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

import AppText from "../../components/common/AppText";
import ScreenContainer from "../../components/common/ScreenContainer";
import { Button, TextField } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import type { RootStackParamList } from "../../navigation/navigationTypes";

type Props = NativeStackScreenProps<RootStackParamList, "Register">;

export default function RegisterScreen({ navigation }: Props) {
  const { colors, isDark, spacing, toggleTheme } = useTheme();
  const { register, clearAuthNotice } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleRegister() {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail || !password) {
      setError("Name, email, and password are required.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    try {
      setIsSubmitting(true);
      setError("");
      clearAuthNotice();

      await register(trimmedName, trimmedEmail, password);
      navigation.goBack();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create account right now.",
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
      {/* Contextual Auth Top Bar */}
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
          accessibilityLabel="Back to sign in"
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
            <AppText variant="displayMdMobile">Create account</AppText>
            <AppText variant="bodyMd" color={colors.onSurfaceVariant}>
              Start saving photos, dates, and GPS pins in your private journal.
            </AppText>
          </View>

          <View style={{ gap: spacing.gutterLg }}>
            <TextField
              label="Full name"
              value={name}
              onChangeText={setName}
              placeholder="Elena Vance"
            />

            <TextField
              label="Email address"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
            />

            <TextField
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="At least 8 characters"
              helperText="Used to encrypt your cloud backup"
              secureTextEntry={!showPassword}
              trailingIcon={showPassword ? "eye-off-outline" : "eye-outline"}
              trailingIconLabel={
                showPassword ? "Hide password" : "Show password"
              }
              onPressTrailingIcon={() => setShowPassword((prev) => !prev)}
            />

            {error ? (
              <AppText variant="bodySm" color={colors.error}>
                {error}
              </AppText>
            ) : null}

            <Button
              title={isSubmitting ? "Creating account..." : "Create account"}
              onPress={() => void handleRegister()}
              disabled={isSubmitting}
            />

            {isSubmitting ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom Switch to Login */}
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
          Already have an account?
        </AppText>
        <Pressable
          onPress={() => navigation.replace("Login")}
          disabled={isSubmitting}
          accessibilityRole="button"
          style={styles.footerLink}
        >
          <AppText variant="labelLg" color={colors.primary}>
            Sign in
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
  content: {
    flexGrow: 1,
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
