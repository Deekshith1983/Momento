import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";

import { Marker } from "react-native-maps";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { useTheme } from "../../context/ThemeContext";

type PulsingLocationMarkerProps = {
  coordinate: {
    latitude: number;
    longitude: number;
  };
};

export default function PulsingLocationMarker({
  coordinate,
}: PulsingLocationMarkerProps) {
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      pulse.value = 0.4;
      return;
    }

    pulse.value = withRepeat(withTiming(1, { duration: 1600 }), -1, false);
  }, [pulse, reducedMotion]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.8 + pulse.value * 1.4 }],
    opacity: 0.55 * (1 - pulse.value),
  }));

  return (
    <Marker
      coordinate={coordinate}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges
    >
      <View style={styles.container}>
        <Animated.View
          style={[
            styles.ring,
            { backgroundColor: theme.primary },
            pulseStyle,
          ]}
        />
        <View
          style={[
            styles.dot,
            {
              backgroundColor: theme.primary,
              borderColor: "#FFFFFF",
            },
          ]}
        />
      </View>
    </Marker>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  ring: {
    position: "absolute",
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2.5,
    elevation: 4,
  },
});
