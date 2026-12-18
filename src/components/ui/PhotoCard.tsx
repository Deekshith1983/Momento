import React from "react";

import { StyleSheet, View } from "react-native";

import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";

import { CATEGORY_ICONS } from "../../constants/categories";
import { useTheme } from "../../context/ThemeContext";
import type { TimelineMemory } from "../../types/memory";
import AppText from "../common/AppText";
import Card from "./Card";
import SyncBadge from "./SyncBadge";

type PhotoCardProps = {
  memory: TimelineMemory;
  variant?: "featured" | "grid";
  selected?: boolean;
  selectionMode?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
};

function formatDisplayDate(dateString: string): string {
  const [year, month, day] = dateString.split("-").map(Number);

  if (!year || !month || !day) {
    return dateString;
  }

  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatShortDate(dateString: string): string {
  const [year, month, day] = dateString.split("-").map(Number);

  if (!year || !month || !day) {
    return dateString;
  }

  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: "short",
    day: "2-digit",
  });
}

export default function PhotoCard({
  memory,
  variant = "grid",
  selected = false,
  selectionMode = false,
  onPress,
  onLongPress,
}: PhotoCardProps) {
  const { colors, radius, spacing } = useTheme();
  const imageUri = memory.cover_thumbnail_path || memory.cover_photo_path;
  const syncState = memory.sync_status === "synced" ? "synced" : "pending";

  if (variant === "featured") {
    return (
      <Card
        variant="elevated"
        onPress={onPress}
        onLongPress={onLongPress}
        accessibilityLabel={`${memory.title}, ${memory.category}`}
        style={[
          styles.featuredCard,
          selected && { borderColor: colors.primary, borderWidth: 2 },
        ]}
      >
        <View
          style={[
            styles.featuredHeader,
            {
              padding: spacing.gutterLg,
              paddingBottom: spacing.gutterSm,
            },
          ]}
        >
          <View style={styles.featuredHeaderText}>
            <AppText variant="headlineMd" numberOfLines={2}>
              {memory.title}
            </AppText>
            <AppText variant="monoSm" color={colors.onSurfaceVariant}>
              {formatDisplayDate(memory.memory_date)}
              {memory.location_name ? ` · ${memory.location_name}` : ""}
            </AppText>
          </View>

          <SyncBadge state={syncState} compact />
        </View>

        {imageUri ? (
          <View style={{ paddingHorizontal: spacing.gutterLg }}>
            <Image
              source={{ uri: imageUri }}
              contentFit="cover"
              transition={180}
              cachePolicy="memory-disk"
              style={[styles.featuredImage, { borderRadius: radius.sm }]}
            />
          </View>
        ) : null}

        {memory.description ? (
          <View
            style={{
              padding: spacing.gutterLg,
              paddingTop: spacing.gutterMd,
            }}
          >
            <AppText
              variant="bodyMd"
              color={colors.onSurfaceVariant}
              numberOfLines={2}
            >
              {memory.description}
            </AppText>
          </View>
        ) : (
          <View style={{ height: spacing.gutterLg }} />
        )}
      </Card>
    );
  }

  return (
    <Card
      variant="interactive"
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityLabel={`${memory.title}, ${memory.category}`}
      style={[
        styles.gridCard,
        selected && { borderColor: colors.primary, borderWidth: 2 },
      ]}
    >
      <View style={styles.gridImageWrapper}>
        {imageUri ? (
          <Image
            source={{ uri: imageUri }}
            contentFit="cover"
            transition={180}
            cachePolicy="memory-disk"
            style={styles.gridImage}
          />
        ) : (
          <View
            style={[
              styles.gridPlaceholder,
              { backgroundColor: colors.surfaceContainer },
            ]}
          >
            <Ionicons
              name={CATEGORY_ICONS[memory.category]}
              size={28}
              color={colors.primary}
            />
          </View>
        )}

        {memory.photo_count > 1 ? (
          <View
            style={[
              styles.photoCountBadge,
              {
                backgroundColor: colors.inverseSurface,
                borderRadius: radius.full,
              },
            ]}
          >
            <AppText variant="monoSm" color={colors.inverseOnSurface}>
              +{memory.photo_count - 1}
            </AppText>
          </View>
        ) : null}

        {selectionMode ? (
          <View
            style={[
              styles.selectBadge,
              {
                backgroundColor: selected
                  ? colors.primary
                  : colors.surfaceContainerLowest,
                borderColor: selected ? colors.primary : colors.outline,
              },
            ]}
          >
            {selected ? (
              <Ionicons name="checkmark" size={14} color={colors.onPrimary} />
            ) : null}
          </View>
        ) : null}
      </View>

      <View
        style={[
          styles.gridBody,
          { padding: spacing.gutterMd, gap: spacing.gutterXs },
        ]}
      >
        <View style={styles.gridTextBlock}>
          <AppText variant="titleMd" numberOfLines={1}>
            {memory.title}
          </AppText>
          <AppText
            variant="bodySm"
            color={colors.onSurfaceVariant}
            numberOfLines={1}
          >
            {memory.location_name || memory.description || memory.category}
          </AppText>
        </View>

        <View
          style={[
            styles.gridFooter,
            {
              borderTopColor: colors.outlineVariant,
              paddingTop: spacing.gutterXs,
            },
          ]}
        >
          <AppText variant="monoSm" color={colors.onSurfaceVariant}>
            {formatShortDate(memory.memory_date)}
          </AppText>
          <SyncBadge state={syncState} compact />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  featuredCard: {
    width: "100%",
  },
  featuredHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  featuredHeaderText: {
    flex: 1,
    gap: 2,
  },
  featuredImage: {
    width: "100%",
    height: 176,
  },
  gridCard: {
    flex: 1,
  },
  gridImageWrapper: {
    height: 112,
    width: "100%",
    position: "relative",
  },
  gridImage: {
    width: "100%",
    height: "100%",
  },
  gridPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  photoCountBadge: {
    position: "absolute",
    right: 6,
    bottom: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  selectBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  gridBody: {
    flex: 1,
    justifyContent: "space-between",
  },
  gridTextBlock: {
    gap: 2,
  },
  gridFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
  },
});
