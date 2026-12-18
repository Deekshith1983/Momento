import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  BackHandler,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";

import {
  CompositeNavigationProp,
  useFocusEffect,
  useNavigation,
} from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { FlashList, type FlashListRef } from "@shopify/flash-list";
import { Ionicons } from "@expo/vector-icons";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import AppButton from "../../components/common/AppButton";
import AppDialog from "../../components/common/AppDialog";
import AppFAB from "../../components/common/AppFAB";
import AppInput from "../../components/common/AppInput";
import AppText from "../../components/common/AppText";
import BlurSurface from "../../components/common/BlurSurface";
import Chip from "../../components/common/Chip";
import EmptyState from "../../components/common/EmptyState";
import ScreenContainer from "../../components/common/ScreenContainer";
import SkeletonBox from "../../components/common/SkeletonBox";
import Thumbnail from "../../components/common/Thumbnail";
import TimelineScrubber, {
  type ScrubberHeader,
} from "../../components/timeline/TimelineScrubber";

import { CATEGORIES, CATEGORY_COLORS } from "../../constants/categories";
import { RADIUS, SHADOWS } from "../../constants/theme";
import { useAuth } from "../../context/AuthContext";
import { useSync } from "../../context/SyncContext";
import { useTheme } from "../../context/ThemeContext";
import {
  deleteMemoriesBatch,
  getTimelineMemoriesPage,
  updateMemoriesCategoryBatch,
  type MemoryFilters,
} from "../../database/repositories/memoryRepository";
import type {
  MainTabParamList,
  RootStackParamList,
} from "../../navigation/navigationTypes";
import {
  triggerConfirmHaptic,
  triggerImpactHaptic,
  triggerSelectionHaptic,
} from "../../services/haptics";
import type { MemoryCategory, TimelineMemory } from "../../types/memory";

type NavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, "Timeline">,
  NativeStackNavigationProp<RootStackParamList>
>;

type TimelineGridItem =
  | { type: "header"; id: string; title: string }
  | { type: "memory"; id: string; memory: TimelineMemory };

const PAGE_SIZE = 60;
const SEARCH_DEBOUNCE_DELAY = 400;
const GRID_GAP = 2;
const ALLOWED_COLUMNS = [2, 3, 4, 5] as const;

function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getDateGroupLabel(dateString: string): {
  key: string;
  label: string;
} {
  const [year, month, day] = dateString.split("-").map(Number);

  if (!year || !month || !day) {
    return { key: "other", label: "Other dates" };
  }

  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (dateString === toLocalIsoDate(today)) {
    return { key: dateString, label: "Today" };
  }

  if (dateString === toLocalIsoDate(yesterday)) {
    return { key: dateString, label: "Yesterday" };
  }

  const parsed = new Date(year, month - 1, day);

  if (year === today.getFullYear()) {
    return {
      key: dateString,
      label: parsed.toLocaleDateString(undefined, {
        weekday: "short",
        day: "numeric",
        month: "short",
      }),
    };
  }

  const monthKey = `${year}-${String(month).padStart(2, "0")}`;
  return {
    key: monthKey,
    label: parsed.toLocaleDateString(undefined, {
      month: "long",
      year: "numeric",
    }),
  };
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
  const { width } = useWindowDimensions();
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const { isAuthenticated } = useAuth();
  const {
    isOnline,
    isSyncing,
    stats,
    syncError,
    syncNow,
    refreshSyncStatus,
  } = useSync();

  const flashListRef = useRef<FlashListRef<TimelineGridItem>>(null);
  const loadingMoreRef = useRef(false);

  const [memories, setMemories] = useState<TimelineMemory[]>([]);
  const [columns, setColumns] = useState<number>(3);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState("");

  // Search and filters
  const [searchText, setSearchText] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<
    MemoryCategory[]
  >([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [appliedFilters, setAppliedFilters] = useState<MemoryFilters>({});
  const [showDateModal, setShowDateModal] = useState(false);
  const [dateFilterError, setDateFilterError] = useState("");

  // Multi-select mode
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showBatchDeleteDialog, setShowBatchDeleteDialog] = useState(false);
  const [showBatchCategoryModal, setShowBatchCategoryModal] = useState(false);

  // UI-thread scroll & pinch shared values
  const scrollY = useSharedValue(0);
  const pinchPreviewScale = useSharedValue(1);
  const pinchStepped = useSharedValue(false);

  // Debounce search query changes
  useEffect(() => {
    const normalizedSearch = searchText.trim();
    const currentAppliedSearch = appliedFilters.searchText ?? "";

    if (normalizedSearch === currentAppliedSearch) {
      return;
    }

    const timeoutId = setTimeout(() => {
      setAppliedFilters((prev) => ({
        ...prev,
        searchText: normalizedSearch || undefined,
      }));
    }, SEARCH_DEBOUNCE_DELAY);

    return () => clearTimeout(timeoutId);
  }, [searchText, appliedFilters.searchText]);

  // Sync category chip taps directly into appliedFilters
  const handleToggleCategoryChip = (category: MemoryCategory) => {
    setSelectedCategories((prev) => {
      const next = prev.includes(category)
        ? prev.filter((item) => item !== category)
        : [...prev, category];

      setAppliedFilters((current) => ({
        ...current,
        categories: next,
      }));

      return next;
    });
  };

  const handleSelectAllCategories = () => {
    setSelectedCategories([]);
    setAppliedFilters((current) => ({
      ...current,
      categories: [],
    }));
  };

  const loadInitialMemories = useCallback(async () => {
    try {
      setError("");
      setIsLoading(true);
      setHasMore(true);
      loadingMoreRef.current = false;

      const result = await getTimelineMemoriesPage(
        PAGE_SIZE,
        0,
        appliedFilters,
      );

      setMemories(result);
      setHasMore(result.length === PAGE_SIZE);
    } catch (err) {
      console.error("Timeline loading error:", err);
      setError("Unable to load memories. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, [appliedFilters]);

  const refreshMemories = useCallback(async () => {
    try {
      setError("");
      setIsRefreshing(true);
      loadingMoreRef.current = false;

      if (isAuthenticated && isOnline) {
        await syncNow(true);
      } else {
        await refreshSyncStatus();
      }

      const result = await getTimelineMemoriesPage(
        PAGE_SIZE,
        0,
        appliedFilters,
      );

      setMemories(result);
      setHasMore(result.length === PAGE_SIZE);
    } catch (err) {
      console.error("Timeline refresh error:", err);
      setError("Unable to refresh memories.");
    } finally {
      setIsRefreshing(false);
    }
  }, [appliedFilters, isAuthenticated, isOnline, syncNow, refreshSyncStatus]);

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
      const result = await getTimelineMemoriesPage(
        PAGE_SIZE,
        memories.length,
        appliedFilters,
      );

      setMemories((prev) => [...prev, ...result]);
      setHasMore(result.length === PAGE_SIZE);
    } catch (err) {
      console.error("Loading more memories error:", err);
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

  useFocusEffect(
    useCallback(() => {
      void loadInitialMemories();
      void refreshSyncStatus();
    }, [loadInitialMemories, refreshSyncStatus]),
  );

  // Android hardware Back exits multi-select mode first.
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        () => {
          if (selectionMode) {
            setSelectionMode(false);
            setSelectedIds([]);
            return true;
          }
          return false;
        },
      );

      return () => subscription.remove();
    }, [selectionMode]),
  );

  const applyDateFilters = () => {
    const cleanStart = startDate.trim();
    const cleanEnd = endDate.trim();

    if (cleanStart && !isValidDate(cleanStart)) {
      setDateFilterError("Enter a valid start date (YYYY-MM-DD).");
      return;
    }

    if (cleanEnd && !isValidDate(cleanEnd)) {
      setDateFilterError("Enter a valid end date (YYYY-MM-DD).");
      return;
    }

    if (cleanStart && cleanEnd && cleanStart > cleanEnd) {
      setDateFilterError("Start date cannot be after end date.");
      return;
    }

    setDateFilterError("");
    setShowDateModal(false);
    setAppliedFilters((prev) => ({
      ...prev,
      startDate: cleanStart || undefined,
      endDate: cleanEnd || undefined,
    }));
  };

  const clearAllFilters = () => {
    setSearchText("");
    setSelectedCategories([]);
    setStartDate("");
    setEndDate("");
    setDateFilterError("");
    setShowDateModal(false);
    setAppliedFilters({});
  };

  const hasActiveFilters =
    Boolean(appliedFilters.searchText) ||
    (appliedFilters.categories?.length ?? 0) > 0 ||
    Boolean(appliedFilters.startDate) ||
    Boolean(appliedFilters.endDate);

  // Flatten memories with sticky date headers for FlashList.
  const { flatItems, stickyHeaderIndices, scrubberHeaders } = useMemo(() => {
    const items: TimelineGridItem[] = [];
    const stickyIndices: number[] = [];
    const headers: ScrubberHeader[] = [];
    let lastGroupKey = "";

    for (const memory of memories) {
      const group = getDateGroupLabel(memory.memory_date);

      if (group.key !== lastGroupKey) {
        lastGroupKey = group.key;
        const headerIndex = items.length;
        stickyIndices.push(headerIndex);
        headers.push({ dataIndex: headerIndex, title: group.label });
        items.push({
          type: "header",
          id: `header-${group.key}`,
          title: group.label,
        });
      }

      items.push({
        type: "memory",
        id: memory.id,
        memory,
      });
    }

    return {
      flatItems: items,
      stickyHeaderIndices: stickyIndices,
      scrubberHeaders: headers,
    };
  }, [memories]);

  const tileSize = Math.floor((width - (columns - 1) * GRID_GAP) / columns);

  const stepColumns = useCallback((delta: number) => {
    setColumns((current) => {
      const currentIdx = ALLOWED_COLUMNS.indexOf(
        current as (typeof ALLOWED_COLUMNS)[number],
      );
      const nextIdx = Math.min(
        ALLOWED_COLUMNS.length - 1,
        Math.max(0, currentIdx + delta),
      );
      const nextCols = ALLOWED_COLUMNS[nextIdx];

      if (nextCols !== current) {
        void triggerSelectionHaptic();
      }
      return nextCols;
    });
  }, []);

  // Pinch gesture: pinch in increases columns (denser), pinch out decreases columns.
  const pinchGesture = Gesture.Pinch()
    .onStart(() => {
      pinchStepped.value = false;
    })
    .onUpdate((event) => {
      pinchPreviewScale.value = Math.max(0.88, Math.min(1.12, event.scale));

      if (pinchStepped.value) {
        return;
      }

      if (event.scale < 0.8) {
        pinchStepped.value = true;
        runOnJS(stepColumns)(1);
      } else if (event.scale > 1.22) {
        pinchStepped.value = true;
        runOnJS(stepColumns)(-1);
      }
    })
    .onFinalize(() => {
      pinchPreviewScale.value = reducedMotion
        ? 1
        : withTiming(1, { duration: 150 });
    });

  const gridAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pinchPreviewScale.value }],
  }));

  // Collapse/fade top title row smoothly as user scrolls down.
  const topTitleAnimatedStyle = useAnimatedStyle(() => {
    if (selectionMode) {
      return { opacity: 1, height: 44 };
    }

    const opacity = interpolate(
      scrollY.value,
      [0, 64],
      [1, 0],
      Extrapolation.CLAMP,
    );
    const height = interpolate(
      scrollY.value,
      [0, 64],
      [44, 0],
      Extrapolation.CLAMP,
    );

    return {
      opacity,
      height,
      overflow: "hidden",
    };
  });

  // Multi-select helpers
  const toggleMemorySelection = (memoryId: string) => {
    void triggerSelectionHaptic();
    setSelectedIds((prev) => {
      const next = prev.includes(memoryId)
        ? prev.filter((id) => id !== memoryId)
        : [...prev, memoryId];

      if (next.length === 0) {
        setSelectionMode(false);
      }
      return next;
    });
  };

  const enterSelectionMode = (memoryId: string) => {
    void triggerImpactHaptic("medium");
    setSelectionMode(true);
    setSelectedIds([memoryId]);
  };

  const exitSelectionMode = () => {
    setSelectionMode(false);
    setSelectedIds([]);
  };

  const handleBatchDelete = async () => {
    setShowBatchDeleteDialog(false);
    await deleteMemoriesBatch(selectedIds);
    void triggerConfirmHaptic();
    exitSelectionMode();
    await loadInitialMemories();
    await refreshSyncStatus();
  };

  const handleBatchCategory = async (category: MemoryCategory) => {
    setShowBatchCategoryModal(false);
    await updateMemoriesCategoryBatch(selectedIds, category);
    void triggerConfirmHaptic();
    exitSelectionMode();
    await loadInitialMemories();
    await refreshSyncStatus();
  };

  const handleBatchShare = async () => {
    const selectedMemories = memories.filter((m) => selectedIds.includes(m.id));
    if (selectedMemories.length === 0) {
      return;
    }

    const lines = selectedMemories.map(
      (m) => `• ${m.title} (${m.memory_date}) [${m.category}]`,
    );

    await Share.share({
      message: `Memories from Memory Map:\n\n${lines.join("\n")}`,
    });
  };

  const renderSkeletonGrid = () => {
    const skeletonSize = Math.floor((width - 4) / 3);
    return (
      <View style={styles.skeletonGrid}>
        {Array.from({ length: 15 }).map((_, index) => (
          <SkeletonBox
            key={index}
            width={skeletonSize}
            height={skeletonSize}
            borderRadius={0}
          />
        ))}
      </View>
    );
  };

  return (
    <ScreenContainer edges={["top", "left", "right"]} style={styles.screen}>
      {/* TOP BAR (collapses while scrolling in browse mode) */}
      <View style={styles.headerContainer}>
        {selectionMode ? (
          <View style={styles.selectionHeader}>
            <Pressable
              onPress={exitSelectionMode}
              accessibilityRole="button"
              accessibilityLabel="Cancel selection"
              style={styles.iconButton}
            >
              <Ionicons name="close" size={24} color={theme.onSurface} />
            </Pressable>

            <AppText variant="titleLarge" style={styles.selectionCountText}>
              {selectedIds.length} selected
            </AppText>

            <Pressable
              onPress={() => setSelectedIds(memories.map((m) => m.id))}
              accessibilityRole="button"
              accessibilityLabel="Select all memories"
              style={styles.selectAllBtn}
            >
              <AppText variant="labelLarge" color={theme.primary}>
                All
              </AppText>
            </Pressable>
          </View>
        ) : (
          <Animated.View style={[styles.titleRow, topTitleAnimatedStyle]}>
            <View style={styles.titleLeft}>
              <AppText variant="titleLarge">Photos</AppText>
              <View style={styles.syncChip}>
                {isSyncing ? (
                  <ActivityIndicator size="small" color={theme.primary} />
                ) : (
                  <Ionicons
                    name={
                      syncError
                        ? "alert-circle-outline"
                        : !isOnline
                          ? "cloud-offline-outline"
                          : stats.pendingChanges > 0
                            ? "cloud-upload-outline"
                            : "cloud-done-outline"
                    }
                    size={16}
                    color={syncError ? theme.error : theme.primary}
                  />
                )}
              </View>
            </View>

            <Pressable
              onPress={() => stepColumns(columns >= 5 ? -3 : 1)}
              accessibilityRole="button"
              accessibilityLabel={`Grid columns ${columns}. Tap to cycle`}
              style={[
                styles.columnPill,
                {
                  backgroundColor: theme.surfaceContainerLow,
                  borderColor: theme.outlineVariant,
                },
              ]}
            >
              <Ionicons name="grid-outline" size={14} color={theme.primary} />
              <AppText variant="caption" color={theme.onSurface}>
                {columns}x
              </AppText>
            </Pressable>
          </Animated.View>
        )}

        {/* SEARCH PILL */}
        <View style={styles.searchBarRow}>
          <View style={styles.searchInputFlex}>
            <AppInput
              value={searchText}
              onChangeText={setSearchText}
              placeholder="Search your memories..."
              autoCapitalize="none"
              autoCorrect={false}
              leadingIcon="search-outline"
              trailingIcon={searchText ? "close-circle" : undefined}
              trailingIconLabel="Clear search"
              onPressTrailingIcon={() => setSearchText("")}
            />
          </View>

          <Pressable
            onPress={() => setShowDateModal(true)}
            accessibilityRole="button"
            accessibilityLabel="Filter by date range"
            style={[
              styles.dateFilterBtn,
              {
                backgroundColor:
                  appliedFilters.startDate || appliedFilters.endDate
                    ? theme.primaryContainer
                    : theme.surfaceContainerLow,
                borderColor:
                  appliedFilters.startDate || appliedFilters.endDate
                    ? theme.primary
                    : theme.outlineVariant,
              },
            ]}
          >
            <Ionicons
              name="calendar-outline"
              size={20}
              color={
                appliedFilters.startDate || appliedFilters.endDate
                  ? theme.onPrimaryContainer
                  : theme.onSurface
              }
            />
          </Pressable>
        </View>

        {/* CATEGORY FILTER CHIPS */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          <Chip
            label="All"
            selected={selectedCategories.length === 0}
            onPress={handleSelectAllCategories}
          />
          {CATEGORIES.map((category) => (
            <Chip
              key={category}
              label={category}
              dotColor={CATEGORY_COLORS[category]}
              selected={selectedCategories.includes(category)}
              onPress={() => handleToggleCategoryChip(category)}
            />
          ))}
        </ScrollView>
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <AppText variant="caption" color={theme.error}>
            {error}
          </AppText>
          <AppButton
            title="Retry"
            variant="text"
            onPress={() => void loadInitialMemories()}
          />
        </View>
      ) : null}

      {/* GOOGLE PHOTOS DENSE GRID */}
      <View style={styles.gridContainer}>
        {isLoading ? (
          renderSkeletonGrid()
        ) : (
          <GestureDetector gesture={pinchGesture}>
            <Animated.View style={[styles.gridContainer, gridAnimatedStyle]}>
              <FlashList
                ref={flashListRef}
                data={flatItems}
                numColumns={columns}
                keyExtractor={(item) => item.id}
                getItemType={(item) => item.type}
                overrideItemLayout={(layout, item, _index, maxCols) => {
                  if (item.type === "header") {
                    layout.span = maxCols;
                  }
                }}
                stickyHeaderIndices={stickyHeaderIndices}
                extraData={{
                  columns,
                  selectionMode,
                  selectedIds,
                }}
                onScroll={(event) => {
                  scrollY.value = event.nativeEvent.contentOffset.y;
                }}
                scrollEventThrottle={16}
                refreshing={isRefreshing}
                onRefresh={() => void refreshMemories()}
                onEndReached={() => void loadMoreMemories()}
                onEndReachedThreshold={0.4}
                contentContainerStyle={styles.flashListContent}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => {
                  if (item.type === "header") {
                    return (
                      <View
                        style={[
                          styles.stickyHeader,
                          { backgroundColor: theme.background },
                        ]}
                      >
                        <AppText variant="titleMedium">{item.title}</AppText>
                      </View>
                    );
                  }

                  const memory = item.memory;
                  const isSelected = selectedIds.includes(memory.id);
                  const thumbUri =
                    memory.cover_thumbnail_path || memory.cover_photo_path;

                  return (
                    <View style={styles.cellWrapper}>
                      <Thumbnail
                        uri={thumbUri}
                        size={tileSize}
                        title={memory.title}
                        category={memory.category}
                        photoCount={memory.photo_count}
                        showTitleOverlay={!selectionMode}
                        selectable={selectionMode}
                        selected={isSelected}
                        onPress={() => {
                          if (selectionMode) {
                            toggleMemorySelection(memory.id);
                            return;
                          }
                          navigation.navigate("MemoryViewer", {
                            memoryId: memory.id,
                            initialPhotoIndex: 0,
                          });
                        }}
                        onLongPress={() => {
                          if (!selectionMode) {
                            enterSelectionMode(memory.id);
                          }
                        }}
                      />
                    </View>
                  );
                }}
                ListEmptyComponent={
                  <EmptyState
                    icon={
                      hasActiveFilters ? "search-outline" : "images-outline"
                    }
                    accentIcon={
                      hasActiveFilters ? "funnel-outline" : "camera-outline"
                    }
                    title={
                      hasActiveFilters
                        ? "No matching memories"
                        : "Your photo journal is empty"
                    }
                    description={
                      hasActiveFilters
                        ? "Try clearing your search or category and date filters."
                        : "Tap the + button to save your first photo memory."
                    }
                    actionLabel={
                      hasActiveFilters ? "Clear Filters" : "Add Memory"
                    }
                    onAction={
                      hasActiveFilters
                        ? clearAllFilters
                        : () => navigation.navigate("AddMemory")
                    }
                  />
                }
                ListFooterComponent={
                  isLoadingMore ? (
                    <View style={styles.footerLoader}>
                      <ActivityIndicator size="small" color={theme.primary} />
                    </View>
                  ) : undefined
                }
              />
            </Animated.View>
          </GestureDetector>
        )}

        {/* RIGHT-EDGE SCRUBBER */}
        {!isLoading && !selectionMode ? (
          <TimelineScrubber
            headers={scrubberHeaders}
            onJumpToIndex={(index) => {
              flashListRef.current?.scrollToIndex({
                index,
                animated: false,
              });
            }}
          />
        ) : null}
      </View>

      {/* MULTI-SELECT ACTION BAR OR FAB */}
      {selectionMode ? (
        <BlurSurface intensity={80} style={[styles.batchBar, SHADOWS.floating]}>
          <View style={styles.batchBarRow}>
            <Pressable
              onPress={() => void handleBatchShare()}
              accessibilityRole="button"
              accessibilityLabel="Share selected memories"
              style={styles.batchAction}
            >
              <Ionicons name="share-outline" size={22} color={theme.onSurface} />
              <AppText variant="caption">Share</AppText>
            </Pressable>

            <Pressable
              onPress={() => setShowBatchCategoryModal(true)}
              accessibilityRole="button"
              accessibilityLabel="Change category"
              style={styles.batchAction}
            >
              <Ionicons
                name="pricetags-outline"
                size={22}
                color={theme.primary}
              />
              <AppText variant="caption" color={theme.primary}>
                Category
              </AppText>
            </Pressable>

            <Pressable
              onPress={() => setShowBatchDeleteDialog(true)}
              accessibilityRole="button"
              accessibilityLabel="Delete selected memories"
              style={styles.batchAction}
            >
              <Ionicons name="trash-outline" size={22} color={theme.error} />
              <AppText variant="caption" color={theme.error}>
                Delete
              </AppText>
            </Pressable>
          </View>
        </BlurSurface>
      ) : (
        <AppFAB
          icon="add"
          accessibilityLabel="Add new memory"
          onPress={() => navigation.navigate("AddMemory")}
          style={styles.fab}
        />
      )}

      {/* DATE RANGE FILTER MODAL */}
      <Modal
        visible={showDateModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDateModal(false)}
      >
        <Pressable
          style={[styles.modalScrim, { backgroundColor: theme.scrim }]}
          onPress={() => setShowDateModal(false)}
        >
          <Pressable
            style={[
              styles.modalSheet,
              {
                backgroundColor: theme.surfaceContainerHigh,
                borderColor: theme.outlineVariant,
              },
            ]}
            onPress={() => undefined}
          >
            <AppText variant="titleLarge">Date Range Filter</AppText>

            <AppInput
              label="Start date"
              value={startDate}
              onChangeText={setStartDate}
              placeholder="YYYY-MM-DD"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <AppInput
              label="End date"
              value={endDate}
              onChangeText={setEndDate}
              placeholder="YYYY-MM-DD"
              autoCapitalize="none"
              autoCorrect={false}
            />

            {dateFilterError ? (
              <AppText variant="caption" color={theme.error}>
                {dateFilterError}
              </AppText>
            ) : null}

            <View style={styles.modalActions}>
              <AppButton
                title="Clear All"
                variant="outlined"
                onPress={clearAllFilters}
                style={styles.modalBtn}
              />
              <AppButton
                title="Apply"
                onPress={applyDateFilters}
                style={styles.modalBtn}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* BATCH CATEGORY MODAL */}
      <Modal
        visible={showBatchCategoryModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowBatchCategoryModal(false)}
      >
        <Pressable
          style={[styles.modalScrim, { backgroundColor: theme.scrim }]}
          onPress={() => setShowBatchCategoryModal(false)}
        >
          <Pressable
            style={[
              styles.modalSheet,
              {
                backgroundColor: theme.surfaceContainerHigh,
                borderColor: theme.outlineVariant,
              },
            ]}
            onPress={() => undefined}
          >
            <AppText variant="titleLarge">Move to Category</AppText>
            <View style={styles.batchCategoryList}>
              {CATEGORIES.map((category) => (
                <Chip
                  key={category}
                  label={category}
                  dotColor={CATEGORY_COLORS[category]}
                  onPress={() => void handleBatchCategory(category)}
                />
              ))}
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* BATCH DELETE CONFIRMATION */}
      <AppDialog
        visible={showBatchDeleteDialog}
        title={`Delete ${selectedIds.length} memor${selectedIds.length === 1 ? "y" : "ies"}?`}
        message="Selected memories will be removed from your grid and queued for deletion on sync."
        confirmLabel="Delete"
        destructive
        onConfirm={() => void handleBatchDelete()}
        onCancel={() => setShowBatchDeleteDialog(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: 0,
    paddingTop: 4,
  },
  headerContainer: {
    paddingHorizontal: 14,
    paddingBottom: 8,
    gap: 8,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  titleLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  syncChip: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  columnPill: {
    minHeight: 36,
    paddingHorizontal: 10,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  selectionHeader: {
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  selectionCountText: {
    flex: 1,
    marginLeft: 8,
  },
  iconButton: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  selectAllBtn: {
    minHeight: 48,
    minWidth: 48,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  searchBarRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  searchInputFlex: {
    flex: 1,
  },
  dateFilterBtn: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  chipRow: {
    gap: 8,
    paddingVertical: 2,
  },
  errorBanner: {
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  gridContainer: {
    flex: 1,
  },
  flashListContent: {
    paddingBottom: 96,
  },
  stickyHeader: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  cellWrapper: {
    paddingRight: GRID_GAP,
    paddingBottom: GRID_GAP,
  },
  skeletonGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: GRID_GAP,
  },
  footerLoader: {
    paddingVertical: 20,
    alignItems: "center",
  },
  fab: {
    position: "absolute",
    right: 16,
    bottom: 16,
  },
  batchBar: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 12,
    borderRadius: RADIUS.xl,
  },
  batchBarRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 8,
  },
  batchAction: {
    minWidth: 72,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  modalScrim: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
  },
  modalSheet: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  modalBtn: {
    flex: 1,
  },
  batchCategoryList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
});
