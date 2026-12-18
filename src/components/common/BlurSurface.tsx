import React, { ReactNode } from "react";

import { Platform, StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import { BlurView } from "expo-blur";

import { useTheme } from "../../context/ThemeContext";

type BlurSurfaceProps = {
  children: ReactNode;
  intensity?: number;
  style?: StyleProp<ViewStyle>;
};

export default function BlurSurface({
  children,
  intensity = 65,
  style,
}: BlurSurfaceProps) {
  const { mode, theme } = useTheme();

  return (
    <BlurView
      intensity={intensity}
      tint={mode === "dark" ? "dark" : "light"}
      blurMethod={Platform.OS === "android" ? "dimezisBlurViewSdk31Plus" : "none"}
      style={[
        styles.container,
        {
          backgroundColor: theme.glassFill,
          borderColor: theme.outlineVariant,
        },
        style,
      ]}
    >
      <View style={styles.inner}>{children}</View>
    </BlurView>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: "hidden",
    borderWidth: 1,
  },
  inner: {
    width: "100%",
  },
});
