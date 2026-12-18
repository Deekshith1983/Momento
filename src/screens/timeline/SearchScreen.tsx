import React, { useCallback, useEffect, useMemo, useState } from "react";

import {
  FlatList,
  Pressable,
  StyleSheet,
  View,
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import AppText from "../../components/common/AppText";
import ScreenContainer from "../../components/common/ScreenContainer";
import {
  Button,
  Card,
  Chip,
  EmptyState,
  Skeleton,
  TextField,
} from "../../components/ui";
import { useTheme } from "../../context/ThemeContext";
import { getTimelineMemoriesPage } from "../../database/repositories/memoryRepository";
import type { RootStackParamList } from "../../navigation/navigationTypes";
import { triggerSelectionHaptic } from "../../services/haptics";
import type { TimelineMemory } from "../../types/memory";

type Props = NativeStackScreenProps<RootStackParamList, "Search">;

const RECENT_SEARCHES_KEY = "@memory_map/recent_searches";

function formatResultDate(dateString: string): string {
  const [year, month, day] = dateString.split("-").map(Number);

  if (!year || !month || !day) {
    return dateString;
  }

  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

export default function SearchScreen({ navigation, route }: Props) {
  const { colors, radius, spacing } = useTheme();
  const [query, setQuery] = useState(route.params?.initialQuery ?? "");
  const [allMemories, setAllMemories] = useState<TimelineMemory[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function loadInitialData() {
      try {
        const [memories, storedRecent] = await Promise.all([
          getTimelineMemoriesPage(500, 0),
          AsyncStorage.getItem(RECENT_SEARCHES_KEY),
        ]);

        if (!mounted) {
          return;
        }

        setAllMemories(memories);

        if (storedRecent) {
          const parsed = JSON.parse(storedRecent);
          if (Array.isArray(parsed)) {
            setRecentSearches(
              parsed.filter((item): item is string => typeof item === "string").slice(0, 6),
            );
          }
        }
      } catch (error) {
        console.log("Search load error:", error);
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    void loadInitialData();

    return () => {
      mounted = false;
    };
  }, []);

  const persistSearchTerm = useCallback(
    (term: string) => {
      const normalized = term.trim();
      if (!normalized) {
        return;
      }

      const next = [
        normalized,
        ...recentSearches.filter(
          (item) => item.toLowerCase() !== normalized.toLowerCase(),
        ),
      ].slice(0, 6);

      setRecentSearches(next);
      void AsyncStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next)).catch(
        () => undefined,
      );
    },
    [recentSearches],
  );

  // When no recent searches exist yet, suggest real categories/places from saved SQLite memories.
  const suggestedQueries = useMemo(() => {
    if (recentSearches.length > 0) {
      return recentSearches;
    }

    const suggestions = new Set<string>();
    for (const memory of allMemories) {
      if (memory.category) {
        suggestions.add(memory.category);
      }
      if (memory.location_name?.trim()) {
        const firstToken = memory.location_name.split(",")[0]?.trim();
        if (firstToken) {
          suggestions.add(firstToken);
        }
      }
      if (suggestions.size >= 4) {
        break;
      }
    }

    return Array.from(suggestions);
  }, [allMemories, recentSearches]);

  const filteredMemories = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      return allMemories;
    }

    return allMemories.filter((item) => {
      const haystack = [
        item.title,
        item.description,
        item.category,
        item.location_name ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(trimmed);
    });
  }, [allMemories, query]);

  const handleOpenMemory = useCallback(
    (memoryId: string) => {
      persistSearchTerm(query);
      navigation.navigate("MemoryDetails", { memoryId });
    },
    [navigation, persistSearchTerm, query],
  );

  return (
    <ScreenContainer padded={false} edges={["top", "bottom"]}>
      {/* Sticky Search Top Bar matching search/code.html */}
      <View
        style={[
          styles.topBar,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.outlineVariant,
            paddingHorizontal: spacing.pageMargin,
            paddingVertical: spacing.gutterSm,
            gap: spacing.gutterSm,
          },
        ]}
      >
        <Button
          variant="icon"
          icon="arrow-back"
          accessibilityLabel="Back to timeline"
          onPress={() => navigation.goBack()}
        />

        <View style={styles.searchFieldWrap}>
          <TextField
            variant="search"
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => persistSearchTerm(query)}
            placeholder="Search memories, places..."
            returnKeyType="search"
            autoFocus
            trailingIcon={query.length > 0 ? "close" : undefined}
            trailingIconLabel="Clear search"
            onPressTrailingIcon={() => setQuery("")}
            accessibilityLabel="Search memories"
          />
        </View>

        <Button
          variant="icon"
          icon="options-outline"
          accessibilityLabel="Open filters"
          onPress={() => navigation.navigate("Filter")}
        />
      </View>

      <FlatList
        data={filteredMemories}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: spacing.pageMargin,
          paddingTop: spacing.gutterLg,
          paddingBottom: spacing.section,
          gap: spacing.gutterMd,
        }}
        ListHeaderComponent={
          <View style={{ gap: spacing.gutterXl, marginBottom: spacing.gutterSm }}>
            {suggestedQueries.length > 0 ? (
              <View style={{ gap: spacing.gutterSm }}>
                <View style={styles.sectionHeaderRow}>
                  <AppText
                    variant="labelSm"
                    color={colors.onSurfaceVariant}
                    style={styles.uppercaseHeading}
                  >
                    {recentSearches.length > 0 ? "Recent searches" : "Quick lookups"}
                  </AppText>
                  <AppText variant="monoSm" color={colors.onSurfaceVariant}>
                    Local SQLite
                  </AppText>
                </View>

                <View style={[styles.chipWrap, { gap: spacing.gutterSm }]}>
                  {suggestedQueries.map((term) => (
                    <Chip
                      key={term}
                      label={term}
                      icon="time-outline"
                      selected={query.trim().toLowerCase() === term.toLowerCase()}
                      onPress={() => {
                        void triggerSelectionHaptic();
                        setQuery(term);
                        persistSearchTerm(term);
                      }}
                    />
                  ))}
                </View>
              </View>
            ) : null}

            <View
              style={[
                styles.resultsHeadingRow,
                {
                  borderBottomColor: colors.outlineVariant,
                  paddingBottom: spacing.gutterXs,
                },
              ]}
            >
              <AppText variant="headlineMd">Results</AppText>
              <AppText variant="monoSm" color={colors.onSurfaceVariant}>
                {filteredMemories.length}{" "}
                {filteredMemories.length === 1 ? "match" : "matches"}
              </AppText>
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const thumbUri = item.cover_thumbnail_path || item.cover_photo_path;
          const subtitleLocation = item.location_name?.trim() || item.category;

          return (
            <Card
              variant="interactive"
              onPress={() => handleOpenMemory(item.id)}
              accessibilityLabel={`${item.title}, ${subtitleLocation}`}
              style={[
                styles.resultRow,
                {
                  padding: spacing.gutterMd,
                  gap: spacing.gutterMd,
                },
              ]}
            >
              {thumbUri ? (
                <Image
                  source={{ uri: thumbUri }}
                  style={[styles.thumbnail, { borderRadius: radius.sm }]}
                  contentFit="cover"
                  transition={150}
                />
              ) : (
                <View
                  style={[
                    styles.thumbnail,
                    styles.placeholderThumb,
                    {
                      borderRadius: radius.sm,
                      backgroundColor: colors.surfaceContainerHigh,
                    },
                  ]}
                >
                  <Ionicons
                    name="images-outline"
                    size={22}
                    color={colors.onSurfaceVariant}
                  />
                </View>
              )}

              <View style={styles.rowTextWrap}>
                <AppText variant="titleMd" numberOfLines={1}>
                  {item.title}
                </AppText>
                <AppText
                  variant="monoSm"
                  color={colors.onSurfaceVariant}
                  numberOfLines={1}
                >
                  {formatResultDate(item.memory_date)} · {subtitleLocation}
                </AppText>
              </View>

              <Pressable hitSlop={8} onPress={() => handleOpenMemory(item.id)}>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={colors.onSurfaceVariant}
                />
              </Pressable>
            </Card>
          );
        }}
        ListEmptyComponent={
          isLoading ? (
            <View style={{ gap: spacing.gutterMd }}>
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} width="100%" height={88} borderRadius={radius.default} />
              ))}
            </View>
          ) : (
            <EmptyState
              icon="search-outline"
              title="No matching memories"
              description={
                query.trim()
                  ? `No saved entries matched "${query.trim()}". Try another keyword or open filters.`
                  : "Start typing a memory title, journal note, or place name."
              }
              actionLabel={query.trim() ? "Clear search" : "Open filters"}
              onAction={() => {
                if (query.trim()) {
                  setQuery("");
                } else {
                  navigation.navigate("Filter");
                }
              }}
            />
          )
        }
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
  },
  searchFieldWrap: {
    flex: 1,
    minWidth: 0,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  uppercaseHeading: {
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  resultsHeadingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
  },
  resultRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  thumbnail: {
    width: 64,
    height: 64,
  },
  placeholderThumb: {
    alignItems: "center",
    justifyContent: "center",
  },
  rowTextWrap: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
});
