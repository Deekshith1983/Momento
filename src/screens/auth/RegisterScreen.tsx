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

type Props = NativeStackScreenProps<RootStackParamList, "Register">;

export default function RegisterScreen({ navigation }: Props) {
  const { theme } = useTheme();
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
            <AppText variant="headlineMedium">Create Account</AppText>
            <AppText variant="bodyMedium" color={theme.onSurfaceVariant}>
              Create an account to back up and synchronize your memories.
            </AppText>
          </View>

          <AppCard style={styles.formCard}>
            <AppInput
              label="Full Name"
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              leadingIcon="person-outline"
            />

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
              placeholder="At least 8 characters"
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
              title={isSubmitting ? "Creating Account..." : "Create Account"}
              icon="person-add-outline"
              onPress={() => void handleRegister()}
              disabled={isSubmitting}
              style={styles.button}
            />

            {isSubmitting ? (
              <ActivityIndicator size="small" color={theme.primary} />
            ) : null}
          </AppCard>

          <AppButton
            title="Already have an account? Log In"
            variant="outlined"
            onPress={() => navigation.replace("Login")}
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
  formCard: {
    gap: 14,
  },
  button: {
    marginTop: 4,
  },
});
