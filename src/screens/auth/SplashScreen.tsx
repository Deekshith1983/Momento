import React, { useEffect } from "react";

import { Pressable, StyleSheet, View } from "react-native";

import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import AppText from "../../components/common/AppText";
import ScreenContainer from "../../components/common/ScreenContainer";
import { Button } from "../../components/ui";
import { useTheme } from "../../context/ThemeContext";

type SplashScreenProps = {
  statusText?: string;
  onContinue?: () => void;
};

export default function SplashScreen({
  statusText = "Opening local SQLite vault...",
  onContinue,
}: SplashScreenProps) {
  const { colors, isDark, radius, shadows, spacing, toggleTheme } = useTheme();
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(0.2);

  useEffect(() => {
    progress.value = reducedMotion ? 0.68 : withTiming(0.85, { duration: 750 });
  }, [progress, reducedMotion]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${Math.round(progress.value * 100)}%`,
  }));

  return (
    <ScreenContainer
      edges={["top", "bottom", "left", "right"]}
      style={[
        styles.screen,
        {
          paddingHorizontal: spacing.gutterXl,
          paddingVertical: spacing.gutterXl,
        },
      ]}
    >
      {/* Top subtle theme toggle */}
      <View style={styles.topRow}>
        <Button
          variant="icon"
          icon={isDark ? "sunny-outline" : "moon-outline"}
          accessibilityLabel="Toggle dark theme"
          onPress={toggleTheme}
        />
      </View>

      {/* Centered Brand Mark & Title */}
      <View style={[styles.centerBlock, { gap: spacing.gutterLg }]}>
        <View
          style={[
            styles.brandMark,
            shadows.md,
            {
              backgroundColor: colors.primary,
              borderRadius: radius.lg,
            },
          ]}
        >
          <Ionicons name="compass" size={40} color={colors.onPrimary} />
        </View>

        <View style={[styles.textBlock, { gap: spacing.gutterXs }]}>
          <AppText variant="displayMdMobile" style={styles.centered}>
            Memory Map
          </AppText>
          <AppText
            variant="bodyMd"
            color={colors.onSurfaceVariant}
            style={styles.centered}
          >
            Your offline-first personal memory journal
          </AppText>
        </View>
      </View>

      {/* Initialization Progress Footer */}
      <View
        style={[
          styles.footer,
          { gap: spacing.gutterMd, paddingBottom: spacing.gutterLg },
        ]}
      >
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={statusText}
          style={[
            styles.progressTrack,
            {
              backgroundColor: colors.surfaceContainerHighest,
              borderRadius: radius.full,
            },
          ]}
        >
          <Animated.View
            style={[
              styles.progressFill,
              {
                backgroundColor: colors.primary,
                borderRadius: radius.full,
              },
              progressStyle,
            ]}
          />
        </View>

        <AppText variant="monoSm" color={colors.onSurfaceVariant}>
          {statusText}
        </AppText>

        {onContinue ? (
          <Pressable
            onPress={onContinue}
            accessibilityRole="button"
            accessibilityLabel="Continue"
            style={styles.continueLink}
          >
            <AppText variant="labelSm" color={colors.primary}>
              Continue
            </AppText>
          </Pressable>
        ) : null}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screen: {
    justifyContent: "space-between",
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  centerBlock: {
    alignItems: "center",
    marginVertical: "auto",
  },
  brandMark: {
    width: 80,
    height: 80,
    alignItems: "center",
    justifyContent: "center",
  },
  textBlock: {
    alignItems: "center",
  },
  centered: {
    textAlign: "center",
  },
  footer: {
    alignItems: "center",
  },
  progressTrack: {
    width: 192,
    height: 6,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
  },
  continueLink: {
    minHeight: 48,
    paddingHorizontal: 16,
    justifyContent: "center",
  },
});
