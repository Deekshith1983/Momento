import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";

import MapView, { type Region } from "react-native-maps";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import GorhomBottomSheet, { BottomSheetFlatList } from "@gorhom/bottom-sheet";
import { Image } from "expo-image";
import type { CompositeNavigationProp } from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import AppText from "../../components/common/AppText";
import MemoryBubbleMarker from "../../components/map/MemoryBubbleMarker";
import PulsingLocationMarker from "../../components/map/PulsingLocationMarker";
import StoryViewerModal from "../../components/map/StoryViewerModal";
import {
  BottomSheet,
  Button,
  Card,
  Chip,
  EmptyState,
  TextField,
} from "../../components/ui";
import {
  CATEGORIES,
  CATEGORY_COLORS,
  CATEGORY_ICONS,
} from "../../constants/categories";
import { DARK_MAP_STYLE, LIGHT_MAP_STYLE } from "../../constants/mapStyles";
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

function formatCoordinates(lat: number, lng: number): string {
  const latDir = lat >= 0 ? "N" : "S";
  const lngDir = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}

function formatMemoryDate(dateString: string): string {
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

export default function MapScreen() {
  const { colors, isDark, mode, radius, shadows, spacing, toggleTheme } =
    useTheme();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const navigation = useNavigation<MapNavigationProp>();

  const mapRef = useRef<MapView>(null);
  const sheetRef = useRef<GorhomBottomSheet>(null);

  const [memories, setMemories] = useState<TimelineMemory[]>([]);
  const [selectedMemoryId, setSelectedMemoryId] = useState<string | null>(null);
  const [sheetIndex, setSheetIndex] = useState(0);
  const [region, setRegion] = useState<Region>(DEFAULT_REGION);
  const [isMapReady, setIsMapReady] = useState(false);

  const [searchText, setSearchText] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<
    MemoryCategory[]
  >([]);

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
            { center: coord, pitch: 20, zoom: 13 },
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
      if (
        result.length > 0 &&
        (!selectedMemoryId || !result.some((m) => m.id === selectedMemoryId))
      ) {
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

  const selectedMemory = useMemo(
    () =>
      memories.find((item) => item.id === selectedMemoryId) ??
      memories[0] ??
      null,
    [memories, selectedMemoryId],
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
        pitch: 20,
      },
      { duration: 450 },
    );
  }, []);

  const handleClusterPress = (cluster: MapCluster) => {
    void triggerImpactHaptic("light");

    if (!cluster.isCluster) {
      const memory = cluster.memories[0];
      focusMemoryOnMap(memory);
      return;
    }

    // Zoom into cluster if far out; otherwise launch Story mode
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

  const recenterBottomOffset = Math.round(windowHeight * 0.34);

  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      {/* Full-Screen Interactive Map */}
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

      {/* Floating Top Search & Filter Overlay (Stitch interactive_memory_map) */}
      <View
        pointerEvents="box-none"
        style={[
          styles.floatingTop,
          {
            paddingTop: Math.max(insets.top, spacing.gutterSm) + spacing.gutterXs,
            paddingHorizontal: spacing.pageMargin,
            gap: spacing.gutterSm,
          },
        ]}
      >
        <View style={[styles.topRow, { gap: spacing.gutterSm }]}>
          <View style={styles.searchPillFlex}>
            <TextField
              variant="search"
              value={searchText}
              onChangeText={setSearchText}
              placeholder="Jump to place or region..."
              autoCapitalize="none"
              autoCorrect={false}
              trailingIcon={searchText ? "close" : undefined}
              trailingIconLabel="Clear map search"
              onPressTrailingIcon={() => setSearchText("")}
              containerStyle={shadows.md}
            />
          </View>

          <Button
            variant="icon"
            icon={isDark ? "sunny-outline" : "moon-outline"}
            accessibilityLabel={
              isDark ? "Switch to light theme" : "Switch to dark theme"
            }
            onPress={toggleTheme}
            style={shadows.md}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.filterChipsRow, { gap: spacing.gutterSm }]}
        >
          <Chip
            label={`All pins (${memories.length})`}
            selected={selectedCategories.length === 0}
            onPress={() => setSelectedCategories([])}
            style={shadows.sm}
          />

          {CATEGORIES.map((category) => (
            <Chip
              key={category}
              label={category}
              iconColor={CATEGORY_COLORS[category]}
              selected={selectedCategories.includes(category)}
              onPress={() => toggleCategory(category)}
              style={shadows.sm}
            />
          ))}

          {memories.length > 1 ? (
            <Chip
              label={`Story (${memories.length})`}
              icon="play-circle-outline"
              iconColor={colors.primary}
              onPress={() => {
                setStoryMemories(memories);
                setStoryVisible(true);
              }}
              style={shadows.sm}
            />
          ) : null}
        </ScrollView>
      </View>

      {/* GPS Recenter Floating Control */}
      {sheetIndex === 0 ? (
        <Button
          variant="icon"
          icon="locate"
          accessibilityLabel="Center map on current GPS location"
          onPress={() => {
            void triggerImpactHaptic("light");
            if (userLocation) {
              mapRef.current?.animateCamera(
                { center: userLocation, pitch: 20, zoom: 14 },
                { duration: 600 },
              );
            } else if (
              selectedMemory?.latitude !== null &&
              selectedMemory?.longitude !== null &&
              selectedMemory
            ) {
              focusMemoryOnMap(selectedMemory);
            }
          }}
          style={[
            styles.recenterButton,
            shadows.md,
            {
              right: spacing.pageMargin,
              bottom: recenterBottomOffset,
            },
          ]}
        />
      ) : null}

      {/* Loading Indicator */}
      {isLoading ? (
        <View style={styles.centerOverlay} pointerEvents="none">
          <Card
            variant="elevated"
            style={[styles.loadingCard, { borderRadius: radius.full }]}
          >
            <ActivityIndicator size="small" color={colors.primary} />
            <AppText variant="labelLg">Loading map...</AppText>
          </Card>
        </View>
      ) : null}

      {/* Error Overlay */}
      {!isLoading && error !== "" ? (
        <View style={styles.centerOverlay}>
          <Card variant="elevated" style={{ gap: spacing.gutterMd }}>
            <AppText variant="bodyMd" color={colors.error}>
              {error}
            </AppText>
            <Button
              variant="secondary"
              title="Retry"
              onPress={() => void loadMemories()}
            />
          </Card>
        </View>
      ) : null}

      {/* Material 3 Preview Bottom Sheet */}
      <BottomSheet
        ref={sheetRef}
        index={0}
        snapPoints={["33%", "58%", "86%"]}
        onChange={(index) => setSheetIndex(index)}
      >
        {memories.length === 0 ? (
          <View style={{ paddingHorizontal: spacing.pageMargin }}>
            <EmptyState
              icon="map-outline"
              title="No pinned memories yet"
              description="Add a GPS or map location to a memory to see pins here."
              actionLabel="Add memory"
              onAction={() => navigation.navigate("AddMemory")}
            />
          </View>
        ) : (
          <View
            style={{
              flex: 1,
              paddingHorizontal: spacing.pageMargin,
              gap: spacing.gutterMd,
            }}
          >
            {/* Selected Memory Preview Card matching Stitch */}
            {selectedMemory ? (
              <View style={{ gap: spacing.gutterMd }}>
                <View style={[styles.previewTopRow, { gap: spacing.gutterMd }]}>
                  {selectedMemory.cover_thumbnail_path ||
                  selectedMemory.cover_photo_path ? (
                    <Image
                      source={{
                        uri:
                          selectedMemory.cover_thumbnail_path ||
                          selectedMemory.cover_photo_path ||
                          undefined,
                      }}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                      style={[
                        styles.previewThumb,
                        {
                          borderRadius: radius.sm,
                          borderColor: colors.outlineVariant,
                        },
                      ]}
                    />
                  ) : (
                    <View
                      style={[
                        styles.previewThumb,
                        styles.previewFallback,
                        {
                          borderRadius: radius.sm,
                          borderColor: colors.outlineVariant,
                          backgroundColor:
                            CATEGORY_COLORS[selectedMemory.category],
                        },
                      ]}
                    >
                      <Ionicons
                        name={CATEGORY_ICONS[selectedMemory.category]}
                        size={26}
                        color={colors.onPrimary}
                      />
                    </View>
                  )}

                  <View style={styles.previewMetaWrap}>
                    <AppText variant="headlineMd" numberOfLines={1}>
                      {selectedMemory.title}
                    </AppText>
                    <AppText
                      variant="monoSm"
                      color={colors.onSurfaceVariant}
                      numberOfLines={1}
                    >
                      {formatMemoryDate(selectedMemory.memory_date)} ·{" "}
                      {selectedMemory.location_name?.trim() ||
                        selectedMemory.category}
                    </AppText>
                    {selectedMemory.latitude !== null &&
                    selectedMemory.longitude !== null ? (
                      <AppText
                        variant="monoSm"
                        color={colors.tertiary}
                        numberOfLines={1}
                      >
                        {formatCoordinates(
                          selectedMemory.latitude,
                          selectedMemory.longitude,
                        )}
                      </AppText>
                    ) : null}
                  </View>
                </View>

                {selectedMemory.description ? (
                  <AppText
                    variant="bodyMd"
                    color={colors.onSurfaceVariant}
                    numberOfLines={2}
                  >
                    {selectedMemory.description}
                  </AppText>
                ) : null}

                <View style={[styles.actionRow, { gap: spacing.gutterSm }]}>
                  <Button
                    variant="secondary"
                    title="View memory"
                    icon="open-outline"
                    onPress={() =>
                      navigation.navigate("MemoryDetails", {
                        memoryId: selectedMemory.id,
                      })
                    }
                    style={styles.flexBtn}
                  />
                  <Button
                    variant="primary"
                    title="Pin here"
                    icon="location-outline"
                    onPress={() => navigation.navigate("AddMemory")}
                    style={styles.flexBtn}
                  />
                </View>
              </View>
            ) : null}

            {/* Expanded Pinned Memories List */}
            {sheetIndex > 0 ? (
              <BottomSheetFlatList
                data={memories}
                keyExtractor={(item: TimelineMemory) => item.id}
                contentContainerStyle={{
                  gap: spacing.gutterSm,
                  paddingBottom: spacing.gutterXl,
                }}
                ListHeaderComponent={
                  <AppText
                    variant="labelSm"
                    color={colors.onSurfaceVariant}
                    style={styles.listHeaderLabel}
                  >
                    All pinned memories ({memories.length})
                  </AppText>
                }
                renderItem={({ item }: { item: TimelineMemory }) => {
                  const thumb = item.cover_thumbnail_path || item.cover_photo_path;
                  const active = item.id === selectedMemory?.id;
                  return (
                    <Card
                      variant={active ? "tinted" : "interactive"}
                      onPress={() => focusMemoryOnMap(item)}
                      style={styles.listRow}
                    >
                      {thumb ? (
                        <Image
                          source={{ uri: thumb }}
                          contentFit="cover"
                          cachePolicy="memory-disk"
                          style={[
                            styles.listThumb,
                            { borderRadius: radius.sm },
                          ]}
                        />
                      ) : (
                        <View
                          style={[
                            styles.listThumb,
                            styles.previewFallback,
                            {
                              borderRadius: radius.sm,
                              backgroundColor: CATEGORY_COLORS[item.category],
                            },
                          ]}
                        >
                          <Ionicons
                            name={CATEGORY_ICONS[item.category]}
                            size={18}
                            color={colors.onPrimary}
                          />
                        </View>
                      )}
                      <View style={styles.listMeta}>
                        <AppText variant="titleMd" numberOfLines={1}>
                          {item.title}
                        </AppText>
                        <AppText
                          variant="monoSm"
                          color={colors.onSurfaceVariant}
                          numberOfLines={1}
                        >
                          {formatMemoryDate(item.memory_date)} ·{" "}
                          {item.location_name?.trim() || item.category}
                        </AppText>
                      </View>
                      <Button
                        variant="icon"
                        icon="open-outline"
                        accessibilityLabel={`Open ${item.title}`}
                        onPress={() =>
                          navigation.navigate("MemoryDetails", {
                            memoryId: item.id,
                          })
                        }
                      />
                    </Card>
                  );
                }}
              />
            ) : null}
          </View>
        )}
      </BottomSheet>

      {/* Cluster / Visible Memories Story Mode */}
      <StoryViewerModal
        visible={storyVisible}
        memories={storyMemories}
        onClose={() => setStoryVisible(false)}
        onOpenMemory={(memoryId) => {
          setStoryVisible(false);
          navigation.navigate("MemoryDetails", { memoryId });
        }}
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
    left: 0,
    right: 0,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  searchPillFlex: {
    flex: 1,
  },
  filterChipsRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 2,
  },
  recenterButton: {
    position: "absolute",
    zIndex: 10,
  },
  centerOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  loadingCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  previewTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  previewThumb: {
    width: 80,
    height: 80,
    borderWidth: 1,
  },
  previewFallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  previewMetaWrap: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  flexBtn: {
    flex: 1,
  },
  listHeaderLabel: {
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginTop: 4,
  },
  listRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  listThumb: {
    width: 52,
    height: 52,
  },
  listMeta: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
});
