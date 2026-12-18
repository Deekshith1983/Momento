import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import MapView, { Marker, type Region } from "react-native-maps";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { CompositeNavigationProp } from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { useTheme } from "../../context/ThemeContext";
import { getAllMemories } from "../../database/repositories/memoryRepository";
import { getCurrentDeviceLocation } from "../../services/locationService";
import type { Memory } from "../../types/memory";
import type {
  MainTabParamList,
  RootStackParamList,
} from "../../navigation/navigationTypes";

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

const CATEGORY_COLORS: Record<Memory["category"], string> = {
  Travel: "#2196F3",
  Family: "#E91E63",
  Milestone: "#9C27B0",
  Food: "#FF9800",
  Other: "#607D8B",
};

export default function MapScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<MapNavigationProp>();
  const mapRef = useRef<MapView>(null);

  const [memories, setMemories] = useState<Memory[]>([]);
  const [selectedMemory, setSelectedMemory] = useState<Memory | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isMapReady, setIsMapReady] = useState(false);

  const [currentLocationRegion, setCurrentLocationRegion] =
    useState<Region | null>(null);

  // Only memories with valid coordinates can be displayed as markers.
  const locatedMemories = useMemo(
    () =>
      memories.filter(
        (memory) =>
          typeof memory.latitude === "number" &&
          typeof memory.longitude === "number" &&
          Number.isFinite(memory.latitude) &&
          Number.isFinite(memory.longitude),
      ),
    [memories],
  );

  // Get the user's current GPS location.
  useEffect(() => {
    let isActive = true;

    async function loadCurrentLocation() {
      try {
        const location = await getCurrentDeviceLocation();

        if (!isActive) return;

        setCurrentLocationRegion({
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.04,
          longitudeDelta: 0.04,
        });
      } catch (err) {
        console.log("Unable to get current location:", err);
      }
    }

    void loadCurrentLocation();

    return () => {
      isActive = false;
    };
  }, []);

  // Load memories from SQLite.
  const loadMemories = useCallback(async () => {
    try {
      setError("");
      const result = await getAllMemories();
      setMemories(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load saved memories.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Refresh whenever the user opens or returns to the Map tab.
  useFocusEffect(
    useCallback(() => {
      void loadMemories();
    }, [loadMemories]),
  );

  // Move the map to the user's current location when available.
  useEffect(() => {
    if (!isMapReady || !currentLocationRegion) {
      return;
    }

    mapRef.current?.animateToRegion(currentLocationRegion, 800);
  }, [isMapReady, currentLocationRegion]);

  const openMemoryDetails = () => {
    if (!selectedMemory) {
      return;
    }

    navigation.navigate("MemoryDetails", {
      memoryId: selectedMemory.id,
    });
  };

  const formatDate = (date: string) => {
    const parsedDate = new Date(`${date}T00:00:00`);

    if (Number.isNaN(parsedDate.getTime())) {
      return date;
    }

    return parsedDate.toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text style={[styles.heading, { color: theme.text }]}>Memory Map</Text>

        <Text style={[styles.subtitle, { color: theme.muted }]}>
          Explore the places connected to your memories.
        </Text>
      </View>

      <View style={styles.mapContainer}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          initialRegion={DEFAULT_REGION}
          onMapReady={() => setIsMapReady(true)}
          onPress={() => setSelectedMemory(null)}
          showsUserLocation
          showsMyLocationButton
          toolbarEnabled={false}
        >
          {locatedMemories.map((memory) => (
            <Marker
              key={memory.id}
              coordinate={{
                latitude: memory.latitude as number,
                longitude: memory.longitude as number,
              }}
              pinColor={CATEGORY_COLORS[memory.category]}
              title={memory.title}
              description={memory.location_name ?? memory.category}
              onPress={() => setSelectedMemory(memory)}
            />
          ))}
        </MapView>

        {isLoading && (
          <View style={[styles.statusOverlay, { backgroundColor: theme.card }]}>
            <ActivityIndicator size="large" color={theme.primary} />
            <Text style={[styles.statusText, { color: theme.text }]}>
              Loading your memories...
            </Text>
          </View>
        )}

        {!isLoading && error !== "" && (
          <View style={[styles.statusOverlay, { backgroundColor: theme.card }]}>
            <Text style={[styles.statusText, { color: theme.danger }]}>
              {error}
            </Text>

            <Pressable
              style={[styles.retryButton, { backgroundColor: theme.primary }]}
              onPress={() => {
                setIsLoading(true);
                void loadMemories();
              }}
            >
              <Text style={styles.retryButtonText}>Try Again</Text>
            </Pressable>
          </View>
        )}

        {!isLoading && error === "" && locatedMemories.length === 0 && (
          <View style={[styles.emptyOverlay, { backgroundColor: theme.card }]}>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              No locations yet
            </Text>

            <Text style={[styles.emptyDescription, { color: theme.muted }]}>
              Memories with saved locations will appear here. Add a location
              when creating or editing a memory.
            </Text>
          </View>
        )}

        {selectedMemory && (
          <View
            style={[
              styles.previewCard,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
              },
            ]}
          >
            <View style={styles.previewHeader}>
              <View
                style={[
                  styles.categoryDot,
                  {
                    backgroundColor: CATEGORY_COLORS[selectedMemory.category],
                  },
                ]}
              />

              <Text style={[styles.categoryText, { color: theme.muted }]}>
                {selectedMemory.category}
              </Text>

              <Pressable
                onPress={() => setSelectedMemory(null)}
                hitSlop={10}
                accessibilityLabel="Close memory preview"
              >
                <Text style={[styles.closeText, { color: theme.muted }]}>
                  ✕
                </Text>
              </Pressable>
            </View>

            <Text
              style={[styles.previewTitle, { color: theme.text }]}
              numberOfLines={2}
            >
              {selectedMemory.title}
            </Text>

            <Text style={[styles.previewDate, { color: theme.muted }]}>
              {formatDate(selectedMemory.memory_date)}
            </Text>

            {selectedMemory.location_name ? (
              <Text
                style={[styles.previewLocation, { color: theme.muted }]}
                numberOfLines={1}
              >
                {selectedMemory.location_name}
              </Text>
            ) : null}

            <Pressable
              style={[styles.detailsButton, { backgroundColor: theme.primary }]}
              onPress={openMemoryDetails}
            >
              <Text style={styles.detailsButtonText}>View Memory Details</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  heading: {
    fontSize: 24,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  mapContainer: {
    flex: 1,
    overflow: "hidden",
  },
  statusOverlay: {
    position: "absolute",
    top: 20,
    left: 20,
    right: 20,
    padding: 20,
    borderRadius: 14,
    alignItems: "center",
    elevation: 4,
  },
  statusText: {
    marginTop: 10,
    textAlign: "center",
    fontSize: 14,
  },
  retryButton: {
    marginTop: 14,
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  emptyOverlay: {
    position: "absolute",
    left: 20,
    right: 20,
    top: 20,
    padding: 18,
    borderRadius: 14,
    elevation: 4,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 6,
  },
  emptyDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  previewCard: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 20,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    elevation: 6,
  },
  previewHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  categoryDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 7,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: "600",
    flex: 1,
  },
  closeText: {
    fontSize: 18,
    paddingHorizontal: 4,
  },
  previewTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  previewDate: {
    fontSize: 13,
    marginTop: 5,
  },
  previewLocation: {
    fontSize: 13,
    marginTop: 5,
  },
  detailsButton: {
    paddingVertical: 12,
    borderRadius: 9,
    alignItems: "center",
    marginTop: 14,
  },
  detailsButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 14,
  },
});
