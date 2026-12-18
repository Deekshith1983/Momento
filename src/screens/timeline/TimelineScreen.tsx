import React, {
  useCallback,
  useMemo,
  useRef,
  useState,
  useEffect,
} from "react";

import {
  ActivityIndicator,
  Pressable,
  SectionList,
  StyleSheet,
  TextInput,
  View,
} from "react-native";

import {
  CompositeNavigationProp,
  useFocusEffect,
  useNavigation,
} from "@react-navigation/native";

import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import ScreenContainer from "../../components/common/ScreenContainer";
import AppText from "../../components/common/AppText";
import AppCard from "../../components/common/AppCard";
import AppButton from "../../components/common/AppButton";

import type {
  MainTabParamList,
  RootStackParamList,
} from "../../navigation/navigationTypes";

import {
  getMemoriesPage,
  type MemoryFilters,
} from "../../database/repositories/memoryRepository";

import type { Memory, MemoryCategory } from "../../types/memory";

type NavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, "Timeline">,
  NativeStackNavigationProp<RootStackParamList>
>;

type MemorySection = {
  title: string;
  data: Memory[];
};

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_DELAY = 500;

const CATEGORIES: MemoryCategory[] = [
  "Travel",
  "Family",
  "Milestone",
  "Food",
  "Other",
];

const CATEGORY_COLORS: Record<MemoryCategory, string> = {
  Travel: "#2196F3",
  Family: "#E91E63",
  Milestone: "#9C27B0",
  Food: "#FF9800",
  Other: "#607D8B",
};

function getMonthYear(dateString: string): string {
  const [year, month] = dateString.split("-").map(Number);

  if (!year || !month || month < 1 || month > 12) {
    return "Other dates";
  }

  return new Date(year, month - 1, 1).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
}

function formatMemoryDate(dateString: string): string {
  const [year, month, day] = dateString.split("-").map(Number);

  if (!year || !month || !day) {
    return dateString;
  }

  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function isValidDate(dateString: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return false;
  }

  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export default function TimelineScreen() {
  const navigation = useNavigation<NavigationProp>();

  const [memories, setMemories] = useState<Memory[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState("");

  // Search text currently being entered by the user.
  const [searchText, setSearchText] = useState("");

  // Draft category and date filters.
  const [selectedCategories, setSelectedCategories] = useState<
    MemoryCategory[]
  >([]);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Filters currently applied to the database query.
  const [appliedFilters, setAppliedFilters] = useState<MemoryFilters>({});

  const [filterError, setFilterError] = useState("");

  const loadingMoreRef = useRef(false);

  // Automatically apply search after the user stops typing for 500 ms.
  useEffect(() => {
    const normalizedSearch = searchText.trim();
    const currentAppliedSearch = appliedFilters.searchText ?? "";

    // Avoid reloading when the search text is already applied.
    if (normalizedSearch === currentAppliedSearch) {
      return;
    }

    const timeoutId = setTimeout(() => {
      setError("");
      setMemories([]);
      setIsLoading(true);

      setAppliedFilters((previousFilters) => ({
        ...previousFilters,
        searchText: normalizedSearch || undefined,
      }));
    }, SEARCH_DEBOUNCE_DELAY);

    // Cancel the previous timer whenever the user types again.
    return () => clearTimeout(timeoutId);
  }, [searchText, appliedFilters.searchText]);

  // Load the first page using the applied search and filters.
  const loadInitialMemories = useCallback(async () => {
    try {
      setError("");
      setIsLoading(true);
      setHasMore(true);
      loadingMoreRef.current = false;

      const result = await getMemoriesPage(PAGE_SIZE, 0, appliedFilters);

      setMemories(result);
      setHasMore(result.length === PAGE_SIZE);
    } catch (error) {
      console.error("Timeline loading error:", error);
      setError("Unable to load memories. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, [appliedFilters]);

  // Refresh the first page while preserving applied search and filters.
  const refreshMemories = useCallback(async () => {
    try {
      setError("");
      setIsRefreshing(true);
      loadingMoreRef.current = false;

      const result = await getMemoriesPage(PAGE_SIZE, 0, appliedFilters);

      setMemories(result);
      setHasMore(result.length === PAGE_SIZE);
    } catch (error) {
      console.error("Timeline refresh error:", error);
      setError("Unable to refresh memories.");
    } finally {
      setIsRefreshing(false);
    }
  }, [appliedFilters]);

  // Load the next page using the same search and filters.
  const loadMoreMemories = useCallback(async () => {
    if (
      loadingMoreRef.current ||
      isLoading ||
      isRefreshing ||
      isLoadingMore ||
      !hasMore ||
      error
    ) {
      return;
    }

    loadingMoreRef.current = true;
    setIsLoadingMore(true);

    try {
      const result = await getMemoriesPage(
        PAGE_SIZE,
        memories.length,
        appliedFilters,
      );

      setMemories((previous) => [...previous, ...result]);
      setHasMore(result.length === PAGE_SIZE);
    } catch (error) {
      console.error("Loading more memories error:", error);
      setError("Unable to load more memories.");
    } finally {
      loadingMoreRef.current = false;
      setIsLoadingMore(false);
    }
  }, [
    memories.length,
    appliedFilters,
    isLoading,
    isRefreshing,
    isLoadingMore,
    hasMore,
    error,
  ]);

  // Reload when the Timeline tab becomes active.
  useFocusEffect(
    useCallback(() => {
      void loadInitialMemories();
    }, [loadInitialMemories]),
  );

  const toggleCategory = (category: MemoryCategory) => {
    setSelectedCategories((previous) =>
      previous.includes(category)
        ? previous.filter((item) => item !== category)
        : [...previous, category],
    );
  };

  // Apply category and date filters together with the current search.
  const applyFilters = () => {
    const cleanSearch = searchText.trim();
    const cleanStartDate = startDate.trim();
    const cleanEndDate = endDate.trim();

    if (cleanStartDate && !isValidDate(cleanStartDate)) {
      setFilterError("Enter a valid start date in YYYY-MM-DD format.");
      return;
    }

    if (cleanEndDate && !isValidDate(cleanEndDate)) {
      setFilterError("Enter a valid end date in YYYY-MM-DD format.");
      return;
    }

    if (cleanStartDate && cleanEndDate && cleanStartDate > cleanEndDate) {
      setFilterError("Start date cannot be after end date.");
      return;
    }

    setFilterError("");

    const filters: MemoryFilters = {
      searchText: cleanSearch || undefined,
      categories: [...selectedCategories],
      startDate: cleanStartDate || undefined,
      endDate: cleanEndDate || undefined,
    };

    setIsLoading(true);
    setMemories([]);
    setAppliedFilters(filters);
  };

  // Clear search and all filters.
  const clearFilters = () => {
    setSearchText("");
    setSelectedCategories([]);
    setStartDate("");
    setEndDate("");
    setFilterError("");
    setError("");

    setIsLoading(true);
    setMemories([]);
    setAppliedFilters({});
  };

  const hasActiveFilters =
    Boolean(appliedFilters.searchText) ||
    (appliedFilters.categories?.length ?? 0) > 0 ||
    Boolean(appliedFilters.startDate) ||
    Boolean(appliedFilters.endDate);

  // Group the loaded results by month and year.
  const sections = useMemo<MemorySection[]>(() => {
    const grouped = new Map<string, Memory[]>();

    memories.forEach((memory) => {
      const sectionTitle = getMonthYear(memory.memory_date);
      const existing = grouped.get(sectionTitle) ?? [];

      existing.push(memory);
      grouped.set(sectionTitle, existing);
    });

    return Array.from(grouped.entries()).map(([title, data]) => ({
      title,
      data,
    }));
  }, [memories]);

  const openMemoryDetails = (memoryId: string) => {
    navigation.navigate("MemoryDetails", {
      memoryId,
    });
  };

  if (isLoading) {
    return (
      <ScreenContainer style={styles.centered}>
        <ActivityIndicator size="large" />
        <AppText>Loading memories...</AppText>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <AppText variant="title">Your Memories</AppText>

      <AppText color="#697386">Revisit your favourite moments.</AppText>

      {/* SEARCH */}
      <View style={styles.searchContainer}>
        <AppText variant="subtitle">Search memories</AppText>

        <TextInput
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Search by title or description..."
          placeholderTextColor="#8993A4"
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.searchInput}
        />

        <AppText color="#697386" style={styles.helperText}>
          Search automatically after you stop typing.
        </AppText>
      </View>

      {/* CATEGORY FILTERS */}
      <View style={styles.filterContainer}>
        <AppText variant="subtitle">Filter by category</AppText>

        <View style={styles.categoryContainer}>
          {CATEGORIES.map((category) => {
            const isSelected = selectedCategories.includes(category);

            return (
              <Pressable
                key={category}
                onPress={() => toggleCategory(category)}
                style={[
                  styles.categoryChip,
                  {
                    borderColor: CATEGORY_COLORS[category],
                    backgroundColor: isSelected
                      ? CATEGORY_COLORS[category]
                      : "transparent",
                  },
                ]}
              >
                <View
                  style={[
                    styles.categoryDot,
                    {
                      backgroundColor: isSelected
                        ? "#FFFFFF"
                        : CATEGORY_COLORS[category],
                    },
                  ]}
                />

                <AppText
                  color={isSelected ? "#FFFFFF" : CATEGORY_COLORS[category]}
                  style={styles.categoryChipText}
                >
                  {category}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        {/* DATE FILTERS */}
        <AppText variant="subtitle" style={styles.dateHeading}>
          Filter by date
        </AppText>

        <View style={styles.dateContainer}>
          <View style={styles.dateField}>
            <AppText color="#697386">Start date</AppText>

            <TextInput
              value={startDate}
              onChangeText={setStartDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#8993A4"
              style={styles.dateInput}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <View style={styles.dateField}>
            <AppText color="#697386">End date</AppText>

            <TextInput
              value={endDate}
              onChangeText={setEndDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#8993A4"
              style={styles.dateInput}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
        </View>

        {filterError ? <AppText color="red">{filterError}</AppText> : null}

        <View style={styles.filterActions}>
          <View style={styles.filterButton}>
            <AppButton title="Apply Filters" onPress={applyFilters} />
          </View>

          <View style={styles.filterButton}>
            <AppButton
              title="Clear All"
              onPress={clearFilters}
              variant="outline"
            />
          </View>
        </View>
      </View>

      {error ? (
        <View style={styles.errorContainer}>
          <AppText color="red">{error}</AppText>

          <AppButton
            title="Try Again"
            onPress={loadInitialMemories}
            variant="outline"
          />
        </View>
      ) : null}

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.list,
          memories.length === 0 && styles.emptyList,
        ]}
        stickySectionHeadersEnabled={false}
        refreshing={isRefreshing}
        onRefresh={refreshMemories}
        onEndReached={loadMoreMemories}
        onEndReachedThreshold={0.4}
        keyboardShouldPersistTaps="handled"
        renderSectionHeader={({ section }) => (
          <AppText variant="subtitle" style={styles.sectionHeader}>
            {section.title}
          </AppText>
        )}
        renderItem={({ item }) => (
          <AppCard>
            <AppText variant="subtitle">{item.title}</AppText>

            <AppText color="#697386">
              {formatMemoryDate(item.memory_date)}
            </AppText>

            <AppText color={CATEGORY_COLORS[item.category]}>
              {item.category}
            </AppText>

            {item.description ? <AppText>{item.description}</AppText> : null}

            <AppButton
              title="View Memory"
              onPress={() => openMemoryDetails(item.id)}
            />
          </AppCard>
        )}
        ListEmptyComponent={
          <AppCard>
            <AppText variant="subtitle">
              {hasActiveFilters ? "No matching memories" : "No memories yet"}
            </AppText>

            <AppText color="#697386">
              {hasActiveFilters
                ? "Try another search term or change your filters."
                : "Create your first memory to see it here."}
            </AppText>
          </AppCard>
        }
        ListFooterComponent={
          isLoadingMore ? (
            <View style={styles.footer}>
              <ActivityIndicator size="small" />
              <AppText color="#697386">Loading more memories...</AppText>
            </View>
          ) : null
        }
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  searchContainer: {
    marginTop: 16,
    gap: 7,
  },
  searchInput: {
    borderWidth: 1,
    borderColor: "#A0A7B4",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    color: "#202938",
    fontSize: 14,
  },
  helperText: {
    fontSize: 12,
  },
  filterContainer: {
    marginTop: 16,
    gap: 10,
  },
  categoryContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  categoryChip: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
  },
  categoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: "600",
  },
  dateHeading: {
    marginTop: 8,
  },
  dateContainer: {
    flexDirection: "row",
    gap: 10,
  },
  dateField: {
    flex: 1,
    gap: 5,
  },
  dateInput: {
    borderWidth: 1,
    borderColor: "#A0A7B4",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    color: "#202938",
    fontSize: 13,
  },
  filterActions: {
    flexDirection: "row",
    gap: 10,
  },
  filterButton: {
    flex: 1,
  },
  list: {
    paddingVertical: 16,
    gap: 12,
  },
  emptyList: {
    flexGrow: 1,
    justifyContent: "center",
  },
  sectionHeader: {
    marginTop: 12,
    marginBottom: 8,
  },
  footer: {
    paddingVertical: 20,
    alignItems: "center",
    gap: 8,
  },
  errorContainer: {
    gap: 8,
    marginTop: 12,
  },
});
