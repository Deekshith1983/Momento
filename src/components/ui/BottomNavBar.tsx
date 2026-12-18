import React from "react";
import { Pressable, StyleSheet, View } from "react-native";

import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { useTheme } from "../../context/ThemeContext";
import { triggerSelectionHaptic } from "../../services/haptics";
import AppText from "../common/AppText";

const TAB_ICONS: Record<
  string,
  {
    active: keyof typeof Ionicons.glyphMap;
    inactive: keyof typeof Ionicons.glyphMap;
  }
> = {
  Timeline: { active: "images", inactive: "images-outline" },
  Map: { active: "map", inactive: "map-outline" },
  AddMemory: { active: "add-circle", inactive: "add-circle-outline" },
  Settings: { active: "person", inactive: "person-outline" },
};

export default function BottomNavBar({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) {
  const { colors, radius, spacing } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: colors.surfaceContainerLow,
          borderTopColor: colors.outlineVariant,
          paddingHorizontal: spacing.gutterMd,
          paddingTop: spacing.gutterSm,
          paddingBottom: Math.max(insets.bottom, spacing.gutterLg),
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label =
          typeof options.title === "string" ? options.title : route.name;
        const isFocused = state.index === index;
        const iconPair = TAB_ICONS[route.name] ?? {
          active: "ellipse",
          inactive: "ellipse-outline",
        };

        const onPress = () => {
          void triggerSelectionHaptic();

          const event = navigation.emit({
            type: "tabPress",
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: isFocused }}
            accessibilityLabel={label}
            onPress={onPress}
            android_ripple={{ color: colors.ripple, borderless: true }}
            style={styles.item}
          >
            <View
              style={[
                styles.indicator,
                {
                  borderRadius: radius.full,
                  backgroundColor: isFocused
                    ? colors.secondaryContainer
                    : "transparent",
                },
              ]}
            >
              <Ionicons
                name={isFocused ? iconPair.active : iconPair.inactive}
                size={22}
                color={
                  isFocused
                    ? colors.onSecondaryContainer
                    : colors.onSurfaceVariant
                }
              />
            </View>

            <AppText
              variant="labelSm"
              color={isFocused ? colors.onSurface : colors.onSurfaceVariant}
              numberOfLines={1}
            >
              {label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    borderTopWidth: 1,
    gap: 4,
  },
  item: {
    flex: 1,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  indicator: {
    paddingHorizontal: 16,
    paddingVertical: 4,
    alignItems: "center",
    justifyContent: "center",
  },
});
