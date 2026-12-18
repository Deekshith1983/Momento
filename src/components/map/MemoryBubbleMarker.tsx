import React, { useEffect, useState } from "react";
import { Image, StyleSheet, View } from "react-native";

import { Marker } from "react-native-maps";
import { Ionicons } from "@expo/vector-icons";

import AppText from "../common/AppText";
import { CATEGORY_COLORS, CATEGORY_ICONS } from "../../constants/categories";
import { useTheme } from "../../context/ThemeContext";
import type { MapCluster } from "../../utils/mapClustering";

type MemoryBubbleMarkerProps = {
  cluster: MapCluster;
  isSelected: boolean;
  onPress: () => void;
};

// Custom markers in react-native-maps take a native bitmap snapshot whenever
// tracksViewChanges is true. Leaving it true permanently degrades frame rate,
// so we lock tracksViewChanges to false right after the image/layout settles.
export default function MemoryBubbleMarker({
  cluster,
  isSelected,
  onPress,
}: MemoryBubbleMarkerProps) {
  const { theme } = useTheme();
  const lead = cluster.memories[0];
  const thumbUri = lead.cover_thumbnail_path || lead.cover_photo_path;
  const categoryColor = CATEGORY_COLORS[lead.category];

  const [tracksViewChanges, setTracksViewChanges] = useState(true);

  useEffect(() => {
    setTracksViewChanges(true);
    const timer = setTimeout(() => {
      setTracksViewChanges(false);
    }, 300);

    return () => clearTimeout(timer);
  }, [thumbUri, isSelected, cluster.memories.length]);

  const bubbleSize = isSelected ? 58 : 46;

  return (
    <Marker
      coordinate={cluster.coordinate}
      tracksViewChanges={tracksViewChanges}
      onPress={(event) => {
        event.stopPropagation();
        onPress();
      }}
      anchor={{ x: 0.5, y: 1 }}
    >
      <View style={styles.wrapper}>
        <View
          style={[
            styles.bubble,
            {
              width: bubbleSize,
              height: bubbleSize,
              borderRadius: bubbleSize / 2,
              borderColor: isSelected ? categoryColor : "#FFFFFF",
              borderWidth: isSelected ? 3.5 : 2.5,
              backgroundColor: theme.surfaceContainerHigh,
            },
          ]}
        >
          {thumbUri ? (
            <Image
              source={{ uri: thumbUri }}
              style={styles.photo}
              onLoadEnd={() => setTracksViewChanges(false)}
            />
          ) : (
            <View
              style={[
                styles.iconFill,
                { backgroundColor: categoryColor },
              ]}
            >
              <Ionicons
                name={CATEGORY_ICONS[lead.category]}
                size={isSelected ? 22 : 18}
                color="#FFFFFF"
              />
            </View>
          )}
        </View>

        {/* Small category ring/dot or cluster count badge */}
        {cluster.isCluster ? (
          <View
            style={[
              styles.countBadge,
              { backgroundColor: theme.primary, borderColor: "#FFFFFF" },
            ]}
          >
            <AppText
              variant="labelMedium"
              color={theme.onPrimary}
              style={styles.countText}
            >
              {cluster.memories.length}
            </AppText>
          </View>
        ) : (
          <View
            style={[
              styles.categoryDot,
              { backgroundColor: categoryColor, borderColor: "#FFFFFF" },
            ]}
          />
        )}

        {/* Pointer tail */}
        <View
          style={[
            styles.tail,
            {
              borderTopColor: isSelected ? categoryColor : "#FFFFFF",
            },
          ]}
        />
      </View>
    </Marker>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: "center",
    paddingTop: 4,
    paddingHorizontal: 6,
  },
  bubble: {
    overflow: "hidden",
    elevation: 5,
  },
  photo: {
    width: "100%",
    height: "100%",
  },
  iconFill: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryDot: {
    position: "absolute",
    top: 2,
    right: 4,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
  },
  countBadge: {
    position: "absolute",
    top: 0,
    right: 0,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    paddingHorizontal: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  countText: {
    fontSize: 11,
    lineHeight: 13,
  },
  tail: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 7,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    marginTop: -1,
  },
});
