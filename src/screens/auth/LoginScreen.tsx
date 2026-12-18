import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import ScreenContainer from "../../components/common/ScreenContainer";
import AppText from "../../components/common/AppText";
import AppCard from "../../components/common/AppCard";
import AppButton from "../../components/common/AppButton";
import AppInput from "../../components/common/AppInput";

import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import type { RootStackParamList } from "../../navigation/navigationTypes";

type Props = NativeStackScreenProps<RootStackParamList, "Login">;

export default function LoginScreen({ navigation }: Props) {
  const { theme } = useTheme();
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
    <ScreenContainer edges={["bottom", "left", "right"]} style={styles.screen}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={88}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headerBlock}>
            <AppText variant="headlineMedium">Log In</AppText>
            <AppText variant="bodyMedium" color={theme.onSurfaceVariant}>
              Sign in to synchronize your memories and photos across devices.
            </AppText>
          </View>

          {authNotice ? (
            <View
              style={[
                styles.noticeBox,
                {
                  backgroundColor: theme.errorContainer,
                  borderColor: theme.error,
                },
              ]}
            >
              <AppText variant="bodyMedium" color={theme.onErrorContainer}>
                {authNotice}
              </AppText>
            </View>
          ) : null}

          <AppCard style={styles.formCard}>
            <AppInput
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              leadingIcon="mail-outline"
            />

            <AppInput
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
              secureTextEntry={!showPassword}
              leadingIcon="lock-closed-outline"
              trailingIcon={showPassword ? "eye-off-outline" : "eye-outline"}
              trailingIconLabel={
                showPassword ? "Hide password" : "Show password"
              }
              onPressTrailingIcon={() => setShowPassword((prev) => !prev)}
            />

            {error ? (
              <AppText variant="caption" color={theme.error}>
                {error}
              </AppText>
            ) : null}

            <AppButton
              title={isSubmitting ? "Logging In..." : "Log In"}
              icon="log-in-outline"
              onPress={() => void handleLogin()}
              disabled={isSubmitting}
              style={styles.button}
            />

            {isSubmitting ? (
              <ActivityIndicator size="small" color={theme.primary} />
            ) : null}
          </AppCard>

          <AppButton
            title="Need an account? Create Account"
            variant="outlined"
            onPress={() => navigation.replace("Register")}
            disabled={isSubmitting}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: 0,
    paddingTop: 0,
  },
  flex: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 16,
    paddingBottom: 28,
  },
  headerBlock: {
    gap: 4,
  },
  noticeBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  formCard: {
    gap: 14,
  },
  button: {
    marginTop: 4,
  },
});
