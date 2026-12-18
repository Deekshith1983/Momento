import React, { useEffect } from "react";

import { StyleProp, StyleSheet, ViewStyle } from "react-native";

import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { useTheme } from "../../context/ThemeContext";

type SkeletonBoxProps = {
  width: number;
  height: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
};

export default function SkeletonBox({
  width,
  height,
  borderRadius = 4,
  style,
}: SkeletonBoxProps) {
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(0.55);

  useEffect(() => {
    if (reducedMotion) {
      opacity.value = 0.65;
      return;
    }

    opacity.value = withRepeat(
      withSequence(
        withTiming(0.95, { duration: 750 }),
        withTiming(0.45, { duration: 750 }),
      ),
      -1,
      true,
    );
  }, [opacity, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.box,
        {
          width,
          height,
          borderRadius,
          backgroundColor: theme.surfaceContainerHigh,
        },
        animatedStyle,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  box: {
    overflow: "hidden",
  },
});
