import React from "react";

import { Pressable, StyleSheet, View } from "react-native";

import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";

import { CATEGORY_COLORS, CATEGORY_ICONS } from "../../constants/categories";
import { RADIUS } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import type { MemoryCategory } from "../../types/memory";
import AppText from "./AppText";

// Neutral warm-cool blurhash used while images decode from disk.
const DEFAULT_BLURHASH = "L6PZfSi_.AyE_3t7t7R**0o#DgR4";

type ThumbnailProps = {
  uri?: string | null;
  size: number;
  title: string;
  category: MemoryCategory;
  photoCount?: number;
  showTitleOverlay?: boolean;
  selectable?: boolean;
  selected?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  accessibilityLabel?: string;
};

export default function Thumbnail({
  uri,
  size,
  title,
  category,
  photoCount = 0,
  showTitleOverlay = true,
  selectable = false,
  selected = false,
  onPress,
  onLongPress,
  accessibilityLabel,
}: ThumbnailProps) {
  const { theme } = useTheme();
  const categoryColor = CATEGORY_COLORS[category];
  const extraCount = photoCount > 1 ? photoCount - 1 : 0;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={260}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || `${title}, ${category}`}
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.container,
        {
          width: size,
          height: size,
          backgroundColor: theme.surfaceContainer,
          opacity: pressed ? 0.88 : 1,
        },
      ]}
    >
      {uri ? (
        <Image
          source={{ uri }}
          placeholder={{ blurhash: DEFAULT_BLURHASH }}
          placeholderContentFit="cover"
          contentFit="cover"
          transition={180}
          cachePolicy="memory-disk"
          style={[
            styles.image,
            selected && styles.selectedImage,
          ]}
        />
      ) : (
        <View
          style={[
            styles.textTile,
            {
              backgroundColor: theme.surfaceContainerHigh,
            },
            selected && styles.selectedImage,
          ]}
        >
          <View
            style={[
              styles.textTileIconBadge,
              { backgroundColor: categoryColor },
            ]}
          >
            <Ionicons
              name={CATEGORY_ICONS[category]}
              size={size < 95 ? 14 : 18}
              color="#FFFFFF"
            />
          </View>
          {size >= 85 ? (
            <AppText
              variant="caption"
              color={theme.onSurface}
              numberOfLines={2}
              style={styles.textTileTitle}
            >
              {title}
            </AppText>
          ) : null}
        </View>
      )}

      {/* Multi-photo badge (+3) */}
      {extraCount > 0 ? (
        <View style={styles.countBadge}>
          <AppText variant="labelMedium" color="#FFFFFF" style={styles.countText}>
            +{extraCount}
          </AppText>
        </View>
      ) : null}

      {/* Subtle bottom title & category overlay on photo tiles */}
      {uri && showTitleOverlay && size >= 95 ? (
        <View style={styles.bottomOverlay}>
          <View
            style={[styles.categoryDot, { backgroundColor: categoryColor }]}
          />
          <AppText
            variant="caption"
            color="#FFFFFF"
            numberOfLines={1}
            style={styles.overlayTitle}
          >
            {title}
          </AppText>
        </View>
      ) : null}

      {/* Selection ring & checkmark when multi-select mode is active */}
      {selectable ? (
        <View
          style={[
            styles.selectionOverlay,
            selected && { borderColor: theme.primary, borderWidth: 3 },
          ]}
        >
          <View
            style={[
              styles.checkCircle,
              {
                backgroundColor: selected
                  ? theme.primary
                  : "rgba(15, 23, 42, 0.45)",
                borderColor: "#FFFFFF",
              },
            ]}
          >
            {selected ? (
              <Ionicons name="checkmark" size={14} color={theme.onPrimary} />
            ) : null}
          </View>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: "hidden",
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  selectedImage: {
    transform: [{ scale: 0.9 }],
    borderRadius: RADIUS.sm,
  },
  textTile: {
    flex: 1,
    padding: 8,
    justifyContent: "space-between",
  },
  textTileIconBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  textTileTitle: {
    fontSize: 11,
    lineHeight: 14,
  },
  countBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    backgroundColor: "rgba(15, 23, 42, 0.72)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  countText: {
    fontSize: 11,
    lineHeight: 14,
  },
  bottomOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 6,
    paddingVertical: 5,
    backgroundColor: "rgba(15, 23, 42, 0.56)",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  categoryDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  overlayTitle: {
    flex: 1,
    fontSize: 11,
    lineHeight: 14,
  },
  selectionOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    padding: 6,
    alignItems: "flex-start",
    justifyContent: "flex-start",
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
});
