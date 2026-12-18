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
import { Ionicons } from "@expo/vector-icons";

import AppText from "../../components/common/AppText";
import ScreenContainer from "../../components/common/ScreenContainer";
import { Button, TextField } from "../../components/ui";
import { useTheme } from "../../context/ThemeContext";
import type { RootStackParamList } from "../../navigation/navigationTypes";

type Props = NativeStackScreenProps<RootStackParamList, "ForgotPassword">;

export default function ForgotPasswordScreen({ navigation }: Props) {
  const { colors, isDark, radius, spacing, toggleTheme } = useTheme();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);

  function handleSendRecovery() {
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Please enter a valid email address.");
      return;
    }

    setError("");
    setSentTo(trimmed);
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
              paddingVertical: spacing.gutterXl,
              gap: spacing.gutterXl,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: colors.secondaryContainer,
                borderRadius: radius.default,
              },
            ]}
          >
            <Ionicons
              name="key-outline"
              size={24}
              color={colors.onSecondaryContainer}
            />
          </View>

          <View style={{ gap: spacing.gutterXs }}>
            <AppText variant="displayMdMobile">Recover password</AppText>
            <AppText variant="bodyMd" color={colors.onSurfaceVariant}>
              Enter the email linked to your Memory Map account and we'll send a
              recovery link and 6-digit token.
            </AppText>
          </View>

          <View style={{ gap: spacing.gutterLg }}>
            <TextField
              label="Email address"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              error={error}
            />

            <Button title="Send recovery link" onPress={handleSendRecovery} />
          </View>

          {sentTo ? (
            <View
              style={[
                styles.confirmBox,
                {
                  backgroundColor: colors.secondaryContainer,
                  borderColor: colors.secondary,
                  borderRadius: radius.default,
                  padding: spacing.gutterLg,
                  gap: spacing.gutterSm,
                },
              ]}
            >
              <View style={[styles.confirmHeader, { gap: spacing.gutterSm }]}>
                <Ionicons
                  name="mail-unread-outline"
                  size={20}
                  color={colors.onSecondaryContainer}
                />
                <AppText
                  variant="titleMd"
                  color={colors.onSecondaryContainer}
                >
                  Check your inbox
                </AppText>
              </View>

              <AppText variant="bodySm" color={colors.onSecondaryContainer}>
                We prepared recovery instructions for {sentTo}. (Backend email
                dispatch can be connected in a future API endpoint.)
              </AppText>

              <Pressable
                onPress={() =>
                  navigation.navigate("ResetPassword", { email: sentTo })
                }
                accessibilityRole="button"
                style={styles.tokenLink}
              >
                <AppText
                  variant="labelLg"
                  color={colors.onSecondaryContainer}
                  style={styles.underline}
                >
                  Enter recovery token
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
  iconBox: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmBox: {
    borderWidth: 1,
  },
  confirmHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  tokenLink: {
    minHeight: 48,
    justifyContent: "center",
  },
  underline: {
    textDecorationLine: "underline",
  },
});
