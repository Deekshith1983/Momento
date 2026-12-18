import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  ActivityIndicator,
  BackHandler,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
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
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import AppText from "../../components/common/AppText";
import ScreenContainer from "../../components/common/ScreenContainer";
import {
  Button,
  Card,
  Chip,
  Dialog,
  EmptyState,
  FAB,
  PhotoCard,
  Skeleton,
  SyncBadge,
  TextField,
} from "../../components/ui";
import { CATEGORIES, CATEGORY_COLORS } from "../../constants/categories";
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

const PAGE_SIZE = 40;
const SEARCH_DEBOUNCE_DELAY = 400;

function formatCoordinates(lat: number, lng: number): string {
  const latDir = lat >= 0 ? "N" : "S";
  const lngDir = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}

function getRelativeSyncText(lastSyncAt: string | null): string {
  if (!lastSyncAt) {
    return "SQLite · Local";
  }

  const syncTime = new Date(lastSyncAt).getTime();
  if (!Number.isFinite(syncTime)) {
    return "SQLite · Synced";
  }

  const diffMinutes = Math.max(0, Math.floor((Date.now() - syncTime) / 60000));
  if (diffMinutes < 1) {
    return "SQLite · Synced just now";
  }
  if (diffMinutes < 60) {
    return `SQLite · Synced ${diffMinutes}m ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `SQLite · Synced ${diffHours}h ago`;
  }
  return `SQLite · Synced ${Math.floor(diffHours / 24)}d ago`;
}

export default function TimelineScreen() {
  const { width: windowWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { colors, isDark, radius, spacing, toggleTheme } = useTheme();
  const { user, isAuthenticated } = useAuth();
  const {
    isOnline,
    isSyncing,
    stats,
    syncError,
    lastSyncAt,
    syncNow,
    refreshSyncStatus,
  } = useSync();

  const navigation = useNavigation<NavigationProp>();

  const [memories, setMemories] = useState<TimelineMemory[]>([]);
  const [searchText, setSearchText] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<MemoryCategory[]>(
    [],
  );
  const [appliedFilters, setAppliedFilters] = useState<MemoryFilters>({});

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState("");

  // Multi-select mode state
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showBatchDeleteDialog, setShowBatchDeleteDialog] = useState(false);
  const [showBatchCategoryModal, setShowBatchCategoryModal] = useState(false);

  const loadingMoreRef = useRef(false);

  // Debounce live search query changes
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

  const clearAllFilters = () => {
    void triggerSelectionHaptic();
    setSearchText("");
    setSelectedCategories([]);
    setAppliedFilters({});
  };

  const loadInitialMemories = useCallback(async () => {
    try {
      setError("");
      setIsLoading(true);
      setHasMore(true);
      loadingMoreRef.current = false;

      const result = await getTimelineMemoriesPage(PAGE_SIZE, 0, appliedFilters);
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

      const result = await getTimelineMemoriesPage(PAGE_SIZE, 0, appliedFilters);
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

  const hasActiveFilters =
    Boolean(appliedFilters.searchText) ||
    (appliedFilters.categories?.length ?? 0) > 0 ||
    Boolean(appliedFilters.startDate) ||
    Boolean(appliedFilters.endDate);

  const { featuredMemory, featuredLabel, gridMemories } = useMemo(() => {
    if (hasActiveFilters || memories.length === 0) {
      return {
        featuredMemory: null as TimelineMemory | null,
        featuredLabel: "",
        gridMemories: memories,
      };
    }

    const now = new Date();
    const currentYear = now.getFullYear();
    const monthDay = `${String(now.getMonth() + 1).padStart(2, "0")}-${String(
      now.getDate(),
    ).padStart(2, "0")}`;

    const onThisDay = memories.find((item) => {
      const year = Number(item.memory_date.slice(0, 4));
      return (
        year < currentYear && item.memory_date.slice(5, 10) === monthDay
      );
    });

    const chosen = onThisDay ?? memories[0];
    const yearLabel = chosen.memory_date.slice(0, 4) || String(currentYear);
    const label = onThisDay
      ? `On this day · ${yearLabel}`
      : `Latest highlight · ${yearLabel}`;

    return {
      featuredMemory: chosen,
      featuredLabel: label,
      gridMemories: memories.filter((item) => item.id !== chosen.id),
    };
  }, [hasActiveFilters, memories]);

  const cardWidth = (windowWidth - spacing.pageMargin * 2 - spacing.gutterMd) / 2;

  const userInitials = useMemo(() => {
    if (!user?.name) {
      return null;
    }
    return user.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("");
  }, [user?.name]);

  const syncBadgeState = useMemo(() => {
    if (isSyncing) return "syncing" as const;
    if (syncError) return "error" as const;
    if (!isOnline) return "offline" as const;
    if (stats.pendingChanges > 0) return "pending" as const;
    return "synced" as const;
  }, [isOnline, isSyncing, stats.pendingChanges, syncError]);

  const syncBadgeLabel = useMemo(() => {
    if (isSyncing) return "Syncing memories...";
    if (syncError) return "Sync issue · Local SQLite";
    if (!isOnline) return "Offline · Saved to SQLite";
    if (stats.pendingChanges > 0) {
      return `SQLite · ${stats.pendingChanges} pending`;
    }
    return getRelativeSyncText(lastSyncAt);
  }, [isOnline, isSyncing, lastSyncAt, stats.pendingChanges, syncError]);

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

  return (
    <ScreenContainer padded={false} edges={["top"]}>
      {/* STICKY HEADER (Stitch timeline_search_feed) */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.outlineVariant,
            paddingHorizontal: spacing.pageMargin,
            paddingTop: spacing.gutterMd,
            paddingBottom: spacing.gutterMd,
            gap: spacing.gutterMd,
          },
        ]}
      >
        {selectionMode ? (
          <View style={styles.selectionHeaderRow}>
            <View style={[styles.brandLeft, { gap: spacing.gutterSm }]}>
              <Button
                variant="icon"
                icon="close"
                accessibilityLabel="Cancel selection"
                onPress={exitSelectionMode}
              />
              <AppText variant="headlineMd">
                {selectedIds.length} selected
              </AppText>
            </View>
            <Button
              variant="text"
              title="Select all"
              onPress={() => setSelectedIds(memories.map((m) => m.id))}
            />
          </View>
        ) : (
          <View style={styles.brandRow}>
            <View style={[styles.brandLeft, { gap: spacing.gutterSm }]}>
              <View
                style={[
                  styles.emblemBox,
                  {
                    backgroundColor: colors.primary,
                    borderRadius: radius.sm,
                  },
                ]}
              >
                <Ionicons name="compass" size={20} color={colors.onPrimary} />
              </View>
              <View style={styles.brandTitleWrap}>
                <AppText variant="headlineMd" numberOfLines={1}>
                  Memory Map
                </AppText>
                <SyncBadge state={syncBadgeState} label={syncBadgeLabel} />
              </View>
            </View>

            <View style={[styles.headerActions, { gap: spacing.gutterXs }]}>
              <Button
                variant="icon"
                icon={isDark ? "sunny-outline" : "moon-outline"}
                accessibilityLabel={
                  isDark ? "Switch to light theme" : "Switch to dark theme"
                }
                onPress={toggleTheme}
              />

              <Pressable
                onPress={() => navigation.navigate("Settings")}
                accessibilityRole="button"
                accessibilityLabel="Account & Settings"
                style={styles.avatarTouchTarget}
              >
                <View
                  style={[
                    styles.avatarCircle,
                    {
                      backgroundColor: colors.secondaryContainer,
                      borderColor: colors.outlineVariant,
                      borderRadius: radius.full,
                    },
                  ]}
                >
                  {userInitials ? (
                    <AppText
                      variant="labelSm"
                      color={colors.onSecondaryContainer}
                    >
                      {userInitials}
                    </AppText>
                  ) : (
                    <Ionicons
                      name="person-outline"
                      size={18}
                      color={colors.onSecondaryContainer}
                    />
                  )}
                </View>
              </Pressable>
            </View>
          </View>
        )}

        {/* M3 Search Pill */}
        <TextField
          variant="search"
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Search memories, places, dates..."
          returnKeyType="search"
          onSubmitEditing={() =>
            navigation.navigate("Search", { initialQuery: searchText.trim() })
          }
          trailingIcon={searchText ? "close" : "arrow-forward"}
          trailingIconLabel={searchText ? "Clear search" : "Open full search"}
          onPressTrailingIcon={() => {
            if (searchText) {
              setSearchText("");
            } else {
              navigation.navigate("Search", { initialQuery: searchText.trim() });
            }
          }}
        />

        {/* Horizontal Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.chipsRow, { gap: spacing.gutterSm }]}
        >
          <Chip
            label={`All (${stats.totalMemories || memories.length})`}
            selected={selectedCategories.length === 0 && !hasActiveFilters}
            onPress={handleSelectAllCategories}
          />

          {CATEGORIES.map((category) => (
            <Chip
              key={category}
              label={category}
              selected={selectedCategories.includes(category)}
              onPress={() => handleToggleCategoryChip(category)}
            />
          ))}

          <Chip
            label="Filter"
            icon="options-outline"
            iconColor={colors.primary}
            onPress={() =>
              navigation.navigate("Filter", {
                selectedCategories,
              })
            }
          />
        </ScrollView>
      </View>

      {/* MAIN CONTENT */}
      {isLoading && memories.length === 0 ? (
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: spacing.pageMargin,
            paddingTop: spacing.gutterLg,
            gap: spacing.gutterLg,
          }}
        >
          <Skeleton width="100%" height={260} borderRadius={radius.default} />
          <View style={[styles.skeletonRow, { gap: spacing.gutterMd }]}>
            <Skeleton
              width={cardWidth}
              height={210}
              borderRadius={radius.default}
            />
            <Skeleton
              width={cardWidth}
              height={210}
              borderRadius={radius.default}
            />
          </View>
        </ScrollView>
      ) : (
        <FlatList
          data={gridMemories}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={{ gap: spacing.gutterMd }}
          contentContainerStyle={{
            paddingHorizontal: spacing.pageMargin,
            paddingTop: spacing.gutterLg,
            paddingBottom: insets.bottom + 96,
            gap: spacing.gutterMd,
          }}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void refreshMemories()}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          onEndReached={() => void loadMoreMemories()}
          onEndReachedThreshold={0.45}
          ListHeaderComponent={
            <View style={{ gap: spacing.gutterXl, marginBottom: spacing.gutterXs }}>
              {error ? (
                <Card variant="outlined">
                  <View style={[styles.errorRow, { gap: spacing.gutterSm }]}>
                    <AppText variant="bodyMd" color={colors.error}>
                      {error}
                    </AppText>
                    <Button
                      variant="secondary"
                      title="Retry"
                      onPress={() => void loadInitialMemories()}
                    />
                  </View>
                </Card>
              ) : null}

              {/* Featured "On this day" / Latest Highlight Card */}
              {featuredMemory ? (
                <View style={{ gap: spacing.gutterSm }}>
                  <View style={styles.featuredHeaderRow}>
                    <AppText
                      variant="labelSm"
                      color={colors.primary}
                      style={styles.uppercaseLabel}
                    >
                      {featuredLabel}
                    </AppText>
                    {featuredMemory.latitude !== null &&
                    featuredMemory.longitude !== null ? (
                      <AppText variant="monoSm" color={colors.onSurfaceVariant}>
                        {formatCoordinates(
                          featuredMemory.latitude,
                          featuredMemory.longitude,
                        )}
                      </AppText>
                    ) : null}
                  </View>

                  <PhotoCard
                    memory={featuredMemory}
                    variant="featured"
                    selectionMode={selectionMode}
                    selected={selectedIds.includes(featuredMemory.id)}
                    onPress={() => {
                      if (selectionMode) {
                        toggleMemorySelection(featuredMemory.id);
                      } else {
                        navigation.navigate("MemoryDetails", {
                          memoryId: featuredMemory.id,
                        });
                      }
                    }}
                    onLongPress={() => enterSelectionMode(featuredMemory.id)}
                  />
                </View>
              ) : null}

              {/* Archive Section Header */}
              {memories.length > 0 ? (
                <View
                  style={[
                    styles.archiveHeader,
                    {
                      borderBottomColor: colors.outlineVariant,
                      paddingBottom: spacing.gutterXs,
                    },
                  ]}
                >
                  <AppText variant="headlineMd">Recent entries</AppText>
                  <AppText variant="monoSm" color={colors.onSurfaceVariant}>
                    {gridMemories.length} shown
                  </AppText>
                </View>
              ) : null}
            </View>
          }
          renderItem={({ item }) => (
            <View style={{ width: cardWidth }}>
              <PhotoCard
                memory={item}
                variant="grid"
                selectionMode={selectionMode}
                selected={selectedIds.includes(item.id)}
                onPress={() => {
                  if (selectionMode) {
                    toggleMemorySelection(item.id);
                  } else {
                    navigation.navigate("MemoryDetails", { memoryId: item.id });
                  }
                }}
                onLongPress={() => enterSelectionMode(item.id)}
              />
            </View>
          )}
          ListEmptyComponent={
            memories.length === 0 ? (
              <EmptyState
                icon={hasActiveFilters ? "search-outline" : "images-outline"}
                title={
                  hasActiveFilters
                    ? "No matching memories"
                    : "Your fieldbook is empty"
                }
                description={
                  hasActiveFilters
                    ? "Try clearing your search term or category filters."
                    : "Save moments with photos, journal notes, and map pins — stored offline in SQLite."
                }
                actionLabel={hasActiveFilters ? "Clear filters" : "Add memory"}
                onAction={() => {
                  if (hasActiveFilters) {
                    clearAllFilters();
                  } else {
                    navigation.navigate("AddMemory");
                  }
                }}
              />
            ) : undefined
          }
          ListFooterComponent={
            memories.length > 0 ? (
              <View style={{ gap: spacing.gutterMd, marginTop: spacing.gutterSm }}>
                {isLoadingMore ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : null}

                {/* Offline Vault Summary Card matching Stitch */}
                <Card
                  variant="tinted"
                  onPress={() => navigation.navigate("Settings")}
                  accessibilityLabel="Offline vault summary, open Settings"
                  style={styles.vaultCard}
                >
                  <View
                    style={[
                      styles.vaultIconBox,
                      {
                        backgroundColor: colors.secondaryContainer,
                        borderRadius: radius.sm,
                      },
                    ]}
                  >
                    <Ionicons
                      name="server-outline"
                      size={20}
                      color={colors.onSecondaryContainer}
                    />
                  </View>
                  <View style={styles.vaultTextWrap}>
                    <AppText variant="titleMd">Offline vault</AppText>
                    <AppText variant="bodySm" color={colors.onSurfaceVariant}>
                      {stats.totalMemories} saved · {stats.pendingChanges} pending
                    </AppText>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={colors.onSurfaceVariant}
                  />
                </Card>
              </View>
            ) : undefined
          }
        />
      )}

      {/* MULTI-SELECT ACTION BAR OR EXTENDED FAB */}
      {selectionMode ? (
        <View
          style={[
            styles.selectionActionBar,
            {
              backgroundColor: colors.surfaceContainerLow,
              borderTopColor: colors.outlineVariant,
              paddingHorizontal: spacing.pageMargin,
              paddingVertical: spacing.gutterSm,
              paddingBottom: Math.max(insets.bottom, spacing.gutterSm),
            },
          ]}
        >
          <Button
            variant="text"
            title="Category"
            icon="pricetag-outline"
            disabled={selectedIds.length === 0}
            onPress={() => setShowBatchCategoryModal(true)}
          />
          <Button
            variant="text"
            title="Share"
            icon="share-social-outline"
            disabled={selectedIds.length === 0}
            onPress={() => void handleBatchShare()}
          />
          <Button
            variant="destructive"
            title={`Delete (${selectedIds.length})`}
            icon="trash-outline"
            disabled={selectedIds.length === 0}
            onPress={() => setShowBatchDeleteDialog(true)}
          />
        </View>
      ) : (
        <FAB
          label="Add memory"
          icon="camera-outline"
          accessibilityLabel="Add memory"
          onPress={() => navigation.navigate("AddMemory")}
          style={{
            position: "absolute",
            right: spacing.pageMargin,
            bottom: spacing.gutterLg,
          }}
        />
      )}

      {/* Batch Delete Dialog */}
      <Dialog
        visible={showBatchDeleteDialog}
        title={`Delete ${selectedIds.length} ${
          selectedIds.length === 1 ? "memory" : "memories"
        }?`}
        message="Selected entries and their local photo links will be removed from this journal and queued for cloud deletion."
        confirmLabel="Delete permanently"
        cancelLabel="Cancel"
        destructive
        onConfirm={() => void handleBatchDelete()}
        onCancel={() => setShowBatchDeleteDialog(false)}
      />

      {/* Batch Category Modal */}
      <Modal
        visible={showBatchCategoryModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowBatchCategoryModal(false)}
      >
        <Pressable
          style={[styles.modalScrim, { backgroundColor: colors.scrim }]}
          onPress={() => setShowBatchCategoryModal(false)}
        >
          <Pressable
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.surfaceContainerHigh,
                borderColor: colors.outlineVariant,
                borderRadius: radius.lg,
                padding: spacing.gutterXl,
                gap: spacing.gutterMd,
              },
            ]}
            onPress={() => undefined}
          >
            <AppText variant="headlineMd">Change category</AppText>
            <AppText variant="bodyMd" color={colors.onSurfaceVariant}>
              Apply a category to {selectedIds.length} selected{" "}
              {selectedIds.length === 1 ? "memory" : "memories"}.
            </AppText>
            <View style={[styles.chipsRow, { gap: spacing.gutterSm }]}>
              {CATEGORIES.map((category) => (
                <Chip
                  key={category}
                  label={category}
                  iconColor={CATEGORY_COLORS[category]}
                  onPress={() => void handleBatchCategory(category)}
                />
              ))}
            </View>
            <Button
              variant="text"
              title="Cancel"
              onPress={() => setShowBatchCategoryModal(false)}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    borderBottomWidth: 1,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    minWidth: 0,
  },
  emblemBox: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  brandTitleWrap: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarTouchTarget: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarCircle: {
    width: 36,
    height: 36,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  selectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 48,
  },
  chipsRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "nowrap",
  },
  skeletonRow: {
    flexDirection: "row",
  },
  featuredHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  uppercaseLabel: {
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  archiveHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
  },
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  vaultCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  vaultIconBox: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  vaultTextWrap: {
    flex: 1,
    gap: 2,
  },
  selectionActionBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  modalScrim: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  modalCard: {
    borderWidth: 1,
  },
});
