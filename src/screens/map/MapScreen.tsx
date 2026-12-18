import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";

import MapView, { type Region } from "react-native-maps";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import BottomSheet, { BottomSheetFlatList } from "@gorhom/bottom-sheet";
import { Image } from "expo-image";
import type { CompositeNavigationProp } from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import AppButton from "../../components/common/AppButton";
import AppText from "../../components/common/AppText";
import BlurSurface from "../../components/common/BlurSurface";
import BottomSheetWrapper from "../../components/common/BottomSheetWrapper";
import Chip from "../../components/common/Chip";
import EmptyState from "../../components/common/EmptyState";
import FloatingButton from "../../components/common/FloatingButton";
import MemoryBubbleMarker from "../../components/map/MemoryBubbleMarker";
import PulsingLocationMarker from "../../components/map/PulsingLocationMarker";
import StoryViewerModal from "../../components/map/StoryViewerModal";

import { CATEGORIES, CATEGORY_COLORS, CATEGORY_ICONS } from "../../constants/categories";
import { DARK_MAP_STYLE, LIGHT_MAP_STYLE } from "../../constants/mapStyles";
import { RADIUS, SHADOWS } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import { getLocatedMemoriesWithPhotos } from "../../database/repositories/memoryRepository";
import type {
  MainTabParamList,
  RootStackParamList,
} from "../../navigation/navigationTypes";
import { getCurrentDeviceLocation } from "../../services/locationService";
import { triggerImpactHaptic } from "../../services/haptics";
import type { MemoryCategory, TimelineMemory } from "../../types/memory";
import { clusterMemories, type MapCluster } from "../../utils/mapClustering";

type MapNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, "Map">,
  NativeStackNavigationProp<RootStackParamList>
>;

const DEFAULT_REGION: Region = {
  latitude: 20.5937,
  longitude: 78.9629,
  latitudeDelta: 25,
  longitudeDelta: 25,
};

const PEEK_CARD_WIDTH = 248;

export default function MapScreen() {
  const { mode, theme } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<MapNavigationProp>();

  const mapRef = useRef<MapView>(null);
  const sheetRef = useRef<BottomSheet>(null);
  const peekListRef = useRef<any>(null);

  const [memories, setMemories] = useState<TimelineMemory[]>([]);
  const [selectedMemoryId, setSelectedMemoryId] = useState<string | null>(null);
  const [sheetIndex, setSheetIndex] = useState(0);
  const [region, setRegion] = useState<Region>(DEFAULT_REGION);
  const [isMapReady, setIsMapReady] = useState(false);

  const [searchText, setSearchText] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<
    MemoryCategory[]
  >([]);
  const [showFilters, setShowFilters] = useState(false);

  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // Story viewer state
  const [storyMemories, setStoryMemories] = useState<TimelineMemory[]>([]);
  const [storyVisible, setStoryVisible] = useState(false);

  // Get live GPS coordinate once for pulsing dot & initial camera center.
  useEffect(() => {
    let isActive = true;

    async function loadCurrentLocation() {
      try {
        const location = await getCurrentDeviceLocation();
        if (!isActive) return;

        const coord = {
          latitude: location.latitude,
          longitude: location.longitude,
        };
        setUserLocation(coord);

        const nextRegion: Region = {
          ...coord,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        };
        setRegion(nextRegion);

        if (isMapReady) {
          mapRef.current?.animateCamera(
            { center: coord, pitch: 25, zoom: 13 },
            { duration: 750 },
          );
        }
      } catch (err) {
        console.log("Unable to get current location:", err);
      }
    }

    void loadCurrentLocation();

    return () => {
      isActive = false;
    };
  }, [isMapReady]);

  const loadMemories = useCallback(async () => {
    try {
      setError("");
      const result = await getLocatedMemoriesWithPhotos({
        categories: selectedCategories,
        searchText: searchText.trim() || undefined,
      });

      setMemories(result);
      if (result.length > 0 && !selectedMemoryId) {
        setSelectedMemoryId(result[0].id);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load saved memories.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [selectedCategories, searchText, selectedMemoryId]);

  useFocusEffect(
    useCallback(() => {
      void loadMemories();
    }, [loadMemories]),
  );

  const clusters = useMemo(
    () => clusterMemories(memories, region),
    [memories, region],
  );

  const focusMemoryOnMap = useCallback((memory: TimelineMemory) => {
    if (memory.latitude === null || memory.longitude === null) {
      return;
    }

    setSelectedMemoryId(memory.id);
    mapRef.current?.animateCamera(
      {
        center: {
          latitude: memory.latitude,
          longitude: memory.longitude,
        },
        pitch: 25,
      },
      { duration: 450 },
    );
  }, []);

  const handleClusterPress = (cluster: MapCluster) => {
    void triggerImpactHaptic("light");

    if (!cluster.isCluster) {
      const memory = cluster.memories[0];
      focusMemoryOnMap(memory);
      const idx = memories.findIndex((m) => m.id === memory.id);
      if (idx >= 0 && sheetIndex === 0) {
        peekListRef.current?.scrollToIndex?.({ index: idx, animated: true });
      }
      return;
    }

    // If zoomed out, zoom closer into the cluster; if already close, launch Story Mode!
    if (region.latitudeDelta > 0.03) {
      const zoomedRegion: Region = {
        latitude: cluster.coordinate.latitude,
        longitude: cluster.coordinate.longitude,
        latitudeDelta: Math.max(region.latitudeDelta * 0.4, 0.015),
        longitudeDelta: Math.max(region.longitudeDelta * 0.4, 0.015),
      };
      setRegion(zoomedRegion);
      mapRef.current?.animateToRegion(zoomedRegion, 500);
    } else {
      setStoryMemories(cluster.memories);
      setStoryVisible(true);
    }
  };

  const toggleCategory = (category: MemoryCategory) => {
    setSelectedCategories((prev) =>
      prev.includes(category)
        ? prev.filter((item) => item !== category)
        : [...prev, category],
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* FULL-SCREEN MAP BEHIND FLOATING CONTROLS & TAB BAR */}
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={DEFAULT_REGION}
        customMapStyle={mode === "dark" ? DARK_MAP_STYLE : LIGHT_MAP_STYLE}
        pitchEnabled
        rotateEnabled
        showsUserLocation={false}
        showsMyLocationButton={false}
        toolbarEnabled={false}
        onMapReady={() => setIsMapReady(true)}
        onRegionChangeComplete={(nextRegion) => setRegion(nextRegion)}
      >
        {userLocation ? (
          <PulsingLocationMarker coordinate={userLocation} />
        ) : null}

        {clusters.map((cluster) => (
          <MemoryBubbleMarker
            key={cluster.id}
            cluster={cluster}
            isSelected={
              !cluster.isCluster && cluster.memories[0].id === selectedMemoryId
            }
            onPress={() => handleClusterPress(cluster)}
          />
        ))}
      </MapView>

      {/* FLOATING TOP SEARCH + CONTROLS */}
      <View
        pointerEvents="box-none"
        style={[
          styles.floatingTop,
          { paddingTop: Math.max(insets.top, 10) + 6 },
        ]}
      >
        <View style={styles.topRow}>
          <BlurSurface intensity={75} style={[styles.searchPill, SHADOWS.floating]}>
            <View style={styles.searchInner}>
              <Ionicons
                name="search-outline"
                size={18}
                color={theme.onSurfaceVariant}
              />
              <TextInput
                value={searchText}
                onChangeText={setSearchText}
                placeholder="Search places & memories..."
                placeholderTextColor={theme.onSurfaceVariant}
                style={[styles.searchInput, { color: theme.onSurface }]}
                autoCapitalize="none"
                autoCorrect={false}
              />
              {searchText ? (
                <Pressable
                  onPress={() => setSearchText("")}
                  accessibilityRole="button"
                  accessibilityLabel="Clear map search"
                  style={styles.clearIconBtn}
                >
                  <Ionicons
                    name="close-circle"
                    size={18}
                    color={theme.onSurfaceVariant}
                  />
                </Pressable>
              ) : null}
            </View>
          </BlurSurface>

          <FloatingButton
            icon="options-outline"
            accessibilityLabel="Filter map categories"
            active={showFilters || selectedCategories.length > 0}
            onPress={() => setShowFilters((prev) => !prev)}
          />

          <FloatingButton
            icon="locate"
            accessibilityLabel="Center on my location"
            onPress={() => {
              if (userLocation) {
                mapRef.current?.animateCamera(
                  { center: userLocation, pitch: 25, zoom: 14 },
                  { duration: 600 },
                );
              }
            }}
          />
        </View>

        {showFilters ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterChipsRow}
          >
            <Chip
              label="All"
              selected={selectedCategories.length === 0}
              onPress={() => setSelectedCategories([])}
            />
            {CATEGORIES.map((category) => (
              <Chip
                key={category}
                label={category}
                dotColor={CATEGORY_COLORS[category]}
                selected={selectedCategories.includes(category)}
                onPress={() => toggleCategory(category)}
              />
            ))}
          </ScrollView>
        ) : null}

        {memories.length > 1 ? (
          <View style={styles.storyRow}>
            <FloatingButton
              icon="play-circle-outline"
              label={`Story (${memories.length})`}
              accessibilityLabel="Play story of visible memories"
              onPress={() => {
                setStoryMemories(memories);
                setStoryVisible(true);
              }}
            />
          </View>
        ) : null}
      </View>

      {isLoading ? (
        <View style={styles.centerOverlay} pointerEvents="none">
          <BlurSurface intensity={70} style={styles.loadingPill}>
            <View style={styles.loadingInner}>
              <ActivityIndicator size="small" color={theme.primary} />
              <AppText variant="labelLarge">Loading map...</AppText>
            </View>
          </BlurSurface>
        </View>
      ) : null}

      {!isLoading && error !== "" ? (
        <View style={styles.centerOverlay}>
          <BlurSurface intensity={80} style={styles.errorCard}>
            <View style={styles.errorInner}>
              <AppText color={theme.error}>{error}</AppText>
              <AppButton title="Retry" onPress={() => void loadMemories()} />
            </View>
          </BlurSurface>
        </View>
      ) : null}

      {/* SNAP MAP BOTTOM SHEET (PEEK / HALF / FULL) */}
      <BottomSheetWrapper
        ref={sheetRef}
        index={0}
        snapPoints={["24%", "50%", "84%"]}
        onChange={(index) => setSheetIndex(index)}
      >
        <View style={styles.sheetHeader}>
          <AppText variant="titleMedium">
            {memories.length} Pinned Memor{memories.length === 1 ? "y" : "ies"}
          </AppText>
          <AppText variant="caption" color={theme.onSurfaceVariant}>
            {sheetIndex === 0 ? "Swipe cards or drag up" : "Tap to open"}
          </AppText>
        </View>

        {memories.length === 0 ? (
          <EmptyState
            icon="map-outline"
            accentIcon="location-outline"
            title="No pinned memories yet"
            description="Add a GPS or map location to a memory to see photo bubbles here."
            actionLabel="Add Memory"
            onAction={() => navigation.navigate("AddMemory")}
          />
        ) : sheetIndex === 0 ? (
          <BottomSheetFlatList
            ref={peekListRef}
            data={memories}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={PEEK_CARD_WIDTH + 10}
            keyExtractor={(item: TimelineMemory) => item.id}
            contentContainerStyle={styles.peekList}
            onMomentumScrollEnd={(event: any) => {
              const offsetX = event.nativeEvent.contentOffset.x;
              const idx = Math.round(offsetX / (PEEK_CARD_WIDTH + 10));
              const target = memories[idx];
              if (target) {
                focusMemoryOnMap(target);
              }
            }}
            renderItem={({ item }: { item: TimelineMemory }) => {
              const isSelected = item.id === selectedMemoryId;
              const thumb = item.cover_thumbnail_path || item.cover_photo_path;

              return (
                <Pressable
                  onPress={() =>
                    navigation.navigate("MemoryViewer", {
                      memoryId: item.id,
                      initialPhotoIndex: 0,
                    })
                  }
                  style={[
                    styles.peekCard,
                    {
                      backgroundColor: theme.surfaceContainer,
                      borderColor: isSelected
                        ? theme.primary
                        : theme.outlineVariant,
                    },
                  ]}
                >
                  {thumb ? (
                    <Image
                      source={{ uri: thumb }}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                      style={styles.peekThumb}
                    />
                  ) : (
                    <View
                      style={[
                        styles.peekThumbFallback,
                        { backgroundColor: CATEGORY_COLORS[item.category] },
                      ]}
                    >
                      <Ionicons
                        name={CATEGORY_ICONS[item.category]}
                        size={22}
                        color="#FFFFFF"
                      />
                    </View>
                  )}

                  <View style={styles.peekMeta}>
                    <AppText variant="labelLarge" numberOfLines={1}>
                      {item.title}
                    </AppText>
                    <AppText variant="caption" color={theme.onSurfaceVariant}>
                      {item.memory_date} · {item.category}
                    </AppText>
                  </View>
                </Pressable>
              );
            }}
          />
        ) : (
          <BottomSheetFlatList
            data={memories}
            keyExtractor={(item: TimelineMemory) => item.id}
            contentContainerStyle={[
              styles.verticalList,
              { paddingBottom: Math.max(insets.bottom, 20) + 84 },
            ]}
            renderItem={({ item }: { item: TimelineMemory }) => {
              const thumb = item.cover_thumbnail_path || item.cover_photo_path;

              return (
                <Pressable
                  onPress={() => {
                    focusMemoryOnMap(item);
                    navigation.navigate("MemoryViewer", {
                      memoryId: item.id,
                      initialPhotoIndex: 0,
                    });
                  }}
                  style={[
                    styles.listRow,
                    {
                      backgroundColor: theme.surfaceContainer,
                      borderColor: theme.outlineVariant,
                    },
                  ]}
                >
                  {thumb ? (
                    <Image
                      source={{ uri: thumb }}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                      style={styles.listThumb}
                    />
                  ) : (
                    <View
                      style={[
                        styles.listThumbFallback,
                        { backgroundColor: CATEGORY_COLORS[item.category] },
                      ]}
                    >
                      <Ionicons
                        name={CATEGORY_ICONS[item.category]}
                        size={20}
                        color="#FFFFFF"
                      />
                    </View>
                  )}

                  <View style={styles.listRowText}>
                    <AppText variant="titleMedium" numberOfLines={1}>
                      {item.title}
                    </AppText>
                    <AppText variant="caption" color={theme.onSurfaceVariant}>
                      {item.memory_date} · {item.category}
                    </AppText>
                  </View>

                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={theme.onSurfaceVariant}
                  />
                </Pressable>
              );
            }}
          />
        )}
      </BottomSheetWrapper>

      {/* STORY MODE FOR CLUSTER PLAYBACK */}
      <StoryViewerModal
        visible={storyVisible}
        memories={storyMemories}
        onClose={() => setStoryVisible(false)}
        onOpenMemory={(memoryId) =>
          navigation.navigate("MemoryViewer", { memoryId, initialPhotoIndex: 0 })
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  floatingTop: {
    position: "absolute",
    top: 0,
    left: 12,
    right: 12,
    gap: 8,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  searchPill: {
    flex: 1,
    borderRadius: RADIUS.pill,
  },
  searchInner: {
    height: 48,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  clearIconBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  filterChipsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  storyRow: {
    alignItems: "flex-start",
  },
  centerOverlay: {
    position: "absolute",
    top: "40%",
    left: 24,
    right: 24,
    alignItems: "center",
  },
  loadingPill: {
    borderRadius: RADIUS.pill,
  },
  loadingInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  errorCard: {
    borderRadius: RADIUS.lg,
    width: "100%",
  },
  errorInner: {
    padding: 16,
    gap: 10,
  },
  sheetHeader: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  peekList: {
    paddingHorizontal: 16,
    gap: 10,
  },
  peekCard: {
    width: PEEK_CARD_WIDTH,
    height: 76,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  peekThumb: {
    width: 58,
    height: 58,
    borderRadius: RADIUS.sm,
  },
  peekThumbFallback: {
    width: 58,
    height: 58,
    borderRadius: RADIUS.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  peekMeta: {
    flex: 1,
    gap: 2,
  },
  verticalList: {
    paddingHorizontal: 16,
    gap: 10,
  },
  listRow: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  listThumb: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.sm,
  },
  listThumbFallback: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  listRowText: {
    flex: 1,
    gap: 2,
  },
});
