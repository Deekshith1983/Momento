import React, { useCallback, useEffect, useMemo, useState } from "react";

import { FlatList, StyleSheet, useWindowDimensions, View } from "react-native";

import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import AppText from "../../components/common/AppText";
import ScreenContainer from "../../components/common/ScreenContainer";
import {
  Button,
  EmptyState,
  PhotoCard,
  Skeleton,
  TopAppBar,
} from "../../components/ui";
import { CATEGORY_ICONS } from "../../constants/categories";
import { useTheme } from "../../context/ThemeContext";
import { getTimelineMemoriesPage } from "../../database/repositories/memoryRepository";
import type { RootStackParamList } from "../../navigation/navigationTypes";
import type { TimelineMemory } from "../../types/memory";

type Props = NativeStackScreenProps<RootStackParamList, "CategoryMemories">;

export default function CategoryMemoriesScreen({ navigation, route }: Props) {
  const { colors, radius, spacing } = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const cardWidth = (windowWidth - spacing.pageMargin * 2 - spacing.gutterMd) / 2;
  const {
    category,
    categories,
    startDate,
    endDate,
    onlyWithPhotos = false,
    onlyWithGps = false,
    pendingOnly = false,
  } = route.params;

  const [memories, setMemories] = useState<TimelineMemory[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const activeCategories = useMemo(() => {
    if (categories && categories.length > 0) {
      return categories;
    }
    if (category) {
      return [category];
    }
    return undefined;
  }, [categories, category]);

  const loadMemories = useCallback(async () => {
    setIsLoading(true);
    try {
      const rows = await getTimelineMemoriesPage(500, 0, {
        categories: activeCategories,
        startDate,
        endDate,
      });

      const narrowed = rows.filter((item) => {
        if (onlyWithPhotos && item.photo_count <= 0) {
          return false;
        }
        if (onlyWithGps && (item.latitude === null || item.longitude === null)) {
          return false;
        }
        if (pendingOnly && item.sync_status === "synced") {
          return false;
        }
        return true;
      });

      setMemories(narrowed);
    } catch (error) {
      console.log("Failed to load category memories:", error);
    } finally {
      setIsLoading(false);
    }
  }, [
    activeCategories,
    endDate,
    onlyWithGps,
    onlyWithPhotos,
    pendingOnly,
    startDate,
  ]);

  useEffect(() => {
    void loadMemories();
  }, [loadMemories]);

  const headingTitle = useMemo(() => {
    if (category) {
      return category;
    }
    if (activeCategories && activeCategories.length === 1) {
      return activeCategories[0];
    }
    if (activeCategories && activeCategories.length > 1) {
      return activeCategories.join(" · ");
    }
    return "Filtered memories";
  }, [activeCategories, category]);

  const yearRange = useMemo(() => {
    const years = memories
      .map((item) => Number(item.memory_date.slice(0, 4)))
      .filter((year) => Number.isFinite(year) && year > 1900);

    if (years.length === 0) {
      return null;
    }

    const minYear = Math.min(...years);
    const maxYear = Math.max(...years);
    return minYear === maxYear ? `${minYear}` : `${minYear}–${maxYear}`;
  }, [memories]);

  const subtitleText = `${memories.length} ${
    memories.length === 1 ? "memory" : "memories"
  }${yearRange ? ` · ${yearRange}` : ""}`;

  const bannerSummary = useMemo(() => {
    const parts: string[] = [];
    if (startDate || endDate) {
      parts.push(`${startDate ?? "..."} to ${endDate ?? "..."}`);
    }
    if (onlyWithPhotos) {
      parts.push("With photos");
    }
    if (onlyWithGps) {
      parts.push("GPS pinned");
    }
    if (pendingOnly) {
      parts.push("Pending sync");
    }
    return parts.length > 0 ? parts.join(" · ") : "Local SQLite journal";
  }, [endDate, onlyWithGps, onlyWithPhotos, pendingOnly, startDate]);

  const bannerIcon =
    activeCategories && activeCategories.length === 1
      ? CATEGORY_ICONS[activeCategories[0]]
      : "layers-outline";

  return (
    <ScreenContainer padded={false} edges={["top", "bottom"]}>
      <TopAppBar
        title={headingTitle}
        subtitle={subtitleText}
        onBack={() => navigation.goBack()}
        backAccessibilityLabel="Back"
        rightSlot={
          <View style={[styles.rightActions, { gap: spacing.gutterXs }]}>
            <Button
              variant="icon"
              icon="options-outline"
              accessibilityLabel="Refine filters"
              onPress={() =>
                navigation.navigate("Filter", {
                  selectedCategories: activeCategories,
                  startDate,
                  endDate,
                })
              }
            />
            <Button
              variant="icon"
              icon="map-outline"
              accessibilityLabel="View memories on map"
              onPress={() =>
                navigation.navigate("MainTabs", { screen: "Map" })
              }
            />
          </View>
        }
      />

      <FlatList
        data={memories}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={{ gap: spacing.gutterMd }}
        contentContainerStyle={{
          paddingHorizontal: spacing.pageMargin,
          paddingVertical: spacing.gutterLg,
          gap: spacing.gutterMd,
          paddingBottom: spacing.section,
        }}
        ListHeaderComponent={
          <View
            style={[
              styles.banner,
              {
                backgroundColor: colors.secondaryContainer,
                borderColor: colors.secondary,
                borderRadius: radius.default,
                padding: spacing.gutterMd,
                marginBottom: spacing.gutterXs,
              },
            ]}
          >
            <View style={[styles.bannerLeft, { gap: spacing.gutterSm }]}>
              <Ionicons
                name={bannerIcon}
                size={20}
                color={colors.onSecondaryContainer}
              />
              <AppText
                variant="bodySm"
                color={colors.onSecondaryContainer}
                numberOfLines={1}
                style={styles.bannerText}
              >
                {bannerSummary}
              </AppText>
            </View>
            <AppText variant="monoSm" color={colors.onSecondaryContainer}>
              {memories.length} saved
            </AppText>
          </View>
        }
        renderItem={({ item }) => (
          <View style={{ width: cardWidth }}>
            <PhotoCard
              memory={item}
              variant="grid"
              onPress={() =>
                navigation.navigate("MemoryDetails", { memoryId: item.id })
              }
            />
          </View>
        )}
        ListEmptyComponent={
          isLoading ? (
            <View style={[styles.loadingGrid, { gap: spacing.gutterMd }]}>
              {[0, 1, 2, 3].map((index) => (
                <View key={index} style={{ width: cardWidth }}>
                  <Skeleton
                    width="100%"
                    height={210}
                    borderRadius={radius.default}
                  />
                </View>
              ))}
            </View>
          ) : (
            <EmptyState
              icon="images-outline"
              title="No memories match these filters"
              description="Try loosening the date range or attribute toggles, or capture a new entry."
              actionLabel="Adjust filters"
              onAction={() =>
                navigation.navigate("Filter", {
                  selectedCategories: activeCategories,
                  startDate,
                  endDate,
                })
              }
            />
          )
        }
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  rightActions: {
    flexDirection: "row",
    alignItems: "center",
  },
  banner: {
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  bannerLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
  },
  bannerText: {
    flex: 1,
  },
  gridCell: {
    flex: 1,
  },
  loadingGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
});
