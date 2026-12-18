import React, { ReactNode } from "react";

import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import { Edge, SafeAreaView } from "react-native-safe-area-context";

import { useTheme } from "../../context/ThemeContext";

type ScreenContainerProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  edges?: Edge[];
  padded?: boolean;
};

export default function ScreenContainer({
  children,
  style,
  edges = ["top", "left", "right"],
  padded = true,
}: ScreenContainerProps) {
  const { colors, spacing } = useTheme();

  return (
    <SafeAreaView
      edges={edges}
      style={[styles.container, { backgroundColor: colors.surface }]}
    >
      <View
        style={[
          styles.content,
          padded ? { paddingHorizontal: spacing.pageMargin } : null,
          style,
        ]}
      >
        {children}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});
