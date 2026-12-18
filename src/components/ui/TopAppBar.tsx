import React, { ReactNode } from "react";

import { StyleSheet, View } from "react-native";

import { useTheme } from "../../context/ThemeContext";
import AppText from "../common/AppText";
import Button from "./Button";

type TopAppBarProps = {
  title: string;
  subtitle?: ReactNode;
  onBack?: () => void;
  backAccessibilityLabel?: string;
  leftSlot?: ReactNode;
  rightSlot?: ReactNode;
  bordered?: boolean;
};

export default function TopAppBar({
  title,
  subtitle,
  onBack,
  backAccessibilityLabel = "Go back",
  leftSlot,
  rightSlot,
  bordered = true,
}: TopAppBarProps) {
  const { colors, spacing } = useTheme();

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.outlineVariant,
          borderBottomWidth: bordered ? 1 : 0,
          paddingHorizontal: spacing.pageMargin,
          paddingVertical: spacing.gutterSm,
        },
      ]}
    >
      <View style={styles.left}>
        {onBack ? (
          <Button
            variant="icon"
            icon="arrow-back"
            accessibilityLabel={backAccessibilityLabel}
            onPress={onBack}
          />
        ) : null}

        {leftSlot}

        <View style={styles.titleBlock}>
          <AppText variant="headlineMd" numberOfLines={1}>
            {title}
          </AppText>
          {typeof subtitle === "string" ? (
            <AppText
              variant="monoSm"
              color={colors.secondary}
              numberOfLines={1}
            >
              {subtitle}
            </AppText>
          ) : (
            subtitle
          )}
        </View>
      </View>

      {rightSlot ? <View style={styles.right}>{rightSlot}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    minHeight: 64,
  },
  left: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  right: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
});
