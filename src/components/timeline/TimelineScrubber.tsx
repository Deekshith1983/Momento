import React, { useState } from "react";

import { StyleSheet, View } from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import AppText from "../common/AppText";
import { RADIUS, SHADOWS } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import { triggerSelectionHaptic } from "../../services/haptics";

export type ScrubberHeader = {
  dataIndex: number;
  title: string;
};

type TimelineScrubberProps = {
  headers: ScrubberHeader[];
  onJumpToIndex: (dataIndex: number) => void;
};

const THUMB_SIZE = 38;

export default function TimelineScrubber({
  headers,
  onJumpToIndex,
}: TimelineScrubberProps) {
  const { theme } = useTheme();
  const [trackHeight, setTrackHeight] = useState(240);
  const [activeLabel, setActiveLabel] = useState("");

  const thumbY = useSharedValue(0);
  const startY = useSharedValue(0);
  const isDragging = useSharedValue(0);
  const lastHeaderPosition = useSharedValue(-1);

  if (headers.length < 2) {
    return null;
  }

  const maxOffset = Math.max(trackHeight - THUMB_SIZE, 1);

  const notifyJump = (headerPos: number) => {
    const target = headers[headerPos];
    if (!target) {
      return;
    }

    setActiveLabel(target.title);
    void triggerSelectionHaptic();
    onJumpToIndex(target.dataIndex);
  };

  const panGesture = Gesture.Pan()
    .hitSlop({ left: 16, right: 8, top: 8, bottom: 8 })
    .onStart(() => {
      startY.value = thumbY.value;
      isDragging.value = withTiming(1, { duration: 120 });
    })
    .onUpdate((event) => {
      const clamped = Math.max(0, Math.min(maxOffset, startY.value + event.translationY));
      thumbY.value = clamped;

      const ratio = clamped / maxOffset;
      const headerPos = Math.min(
        headers.length - 1,
        Math.max(0, Math.round(ratio * (headers.length - 1))),
      );

      if (headerPos !== lastHeaderPosition.value) {
        lastHeaderPosition.value = headerPos;
        runOnJS(notifyJump)(headerPos);
      }
    })
    .onFinalize(() => {
      isDragging.value = withTiming(0, { duration: 180 });
    });

  const thumbAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: thumbY.value }],
  }));

  const labelAnimatedStyle = useAnimatedStyle(() => ({
    opacity: isDragging.value,
    transform: [
      { translateY: thumbY.value },
      { scale: 0.9 + isDragging.value * 0.1 },
    ],
  }));

  return (
    <View
      pointerEvents="box-none"
      style={styles.trackContainer}
      onLayout={(event) => {
        const nextHeight = event.nativeEvent.layout.height;
        if (nextHeight > THUMB_SIZE) {
          setTrackHeight(nextHeight);
        }
      }}
    >
      {activeLabel ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.floatingLabel,
            SHADOWS.soft,
            {
              backgroundColor: theme.surfaceContainerHigh,
              borderColor: theme.outlineVariant,
            },
            labelAnimatedStyle,
          ]}
        >
          <AppText variant="labelLarge" color={theme.onSurface}>
            {activeLabel}
          </AppText>
        </Animated.View>
      ) : null}

      <GestureDetector gesture={panGesture}>
        <Animated.View
          accessibilityRole="adjustable"
          accessibilityLabel="Timeline date scrubber"
          style={[
            styles.thumb,
            SHADOWS.soft,
            {
              backgroundColor: theme.surfaceContainerHigh,
              borderColor: theme.outlineVariant,
            },
            thumbAnimatedStyle,
          ]}
        >
          <Ionicons name="swap-vertical" size={16} color={theme.primary} />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  trackContainer: {
    position: "absolute",
    top: 12,
    bottom: 96,
    right: 6,
    width: 44,
    alignItems: "flex-end",
  },
  thumb: {
    width: 34,
    height: THUMB_SIZE,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  floatingLabel: {
    position: "absolute",
    right: 46,
    minHeight: THUMB_SIZE,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    justifyContent: "center",
  },
});
