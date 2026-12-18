import React, { useCallback, useState } from "react";

import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import MapView, { Marker } from "react-native-maps";

import AppText from "../../components/common/AppText";
import ScreenContainer from "../../components/common/ScreenContainer";
import {
  Button,
  Card,
  Chip,
  Dialog,
  EmptyState,
  SyncBadge,
  TopAppBar,
} from "../../components/ui";
import { CATEGORY_COLORS } from "../../constants/categories";
import { DARK_MAP_STYLE, LIGHT_MAP_STYLE } from "../../constants/mapStyles";
import { useTheme } from "../../context/ThemeContext";
import {
  deleteMemory,
  getMemoryById,
  getMemoryPhotos,
} from "../../database/repositories/memoryRepository";
import type { RootStackParamList } from "../../navigation/navigationTypes";
import { triggerConfirmHaptic } from "../../services/haptics";
import type { Memory, MemoryPhoto } from "../../types/memory";

type Props = NativeStackScreenProps<RootStackParamList, "MemoryDetails">;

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

function formatCoordinates(lat: number, lng: number): string {
  const latDir = lat >= 0 ? "N" : "S";
  const lngDir = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}

export default function MemoryDetailsScreen({ route, navigation }: Props) {
  const { memoryId } = route.params;
  const { colors, mode, radius, shadows, spacing } = useTheme();

  const [memory, setMemory] = useState<Memory | null>(null);
  const [photos, setPhotos] = useState<MemoryPhoto[]>([]);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const loadMemoryDetails = useCallback(async () => {
    try {
      setError("");
      const [memoryResult, photoResult] = await Promise.all([
        getMemoryById(memoryId),
        getMemoryPhotos(memoryId),
      ]);

      setMemory(memoryResult);
      setPhotos(photoResult);
      setActivePhotoIndex((current) =>
        photoResult.length === 0 ? 0 : Math.min(current, photoResult.length - 1),
      );
    } catch (err) {
      console.error("Memory details loading error:", err);
      setError("Unable to load this memory.");
    } finally {
      setIsLoading(false);
    }
  }, [memoryId]);

  useFocusEffect(
    useCallback(() => {
      void loadMemoryDetails();
    }, [loadMemoryDetails]),
  );

  async function handleConfirmDelete() {
    setShowDeleteDialog(false);

    try {
      await deleteMemory(memoryId);
      void triggerConfirmHaptic();
      navigation.goBack();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete this memory.",
      );
    }
  }

  if (isLoading) {
    return (
      <ScreenContainer edges={["top", "bottom"]} style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
        <AppText variant="bodyMd" color={colors.onSurfaceVariant}>
          Loading memory...
        </AppText>
      </ScreenContainer>
    );
  }

  if (error || !memory) {
    return (
      <ScreenContainer padded={false} edges={["top", "bottom"]}>
        <TopAppBar
          title="Memory"
          onBack={() => navigation.goBack()}
          backAccessibilityLabel="Back to timeline"
        />
        <View style={styles.centered}>
          <EmptyState
            icon="alert-circle-outline"
            title={error ? "Could not open memory" : "Memory not found"}
            description={
              error || "This memory may have been deleted from your device."
            }
            actionLabel="Go back"
            onAction={() => navigation.goBack()}
          />
        </View>
      </ScreenContainer>
    );
  }

  const activePhoto = photos[activePhotoIndex] ?? photos[0];
  const syncBadgeState =
    memory.sync_status === "synced"
      ? "synced"
      : memory.sync_status === "conflict"
        ? "error"
        : "pending";

  return (
    <ScreenContainer padded={false} edges={["top", "bottom"]}>
      {/* Contextual Top App Bar matching memory_details/code.html */}
      <TopAppBar
        title="Memory"
        subtitle={<SyncBadge state={syncBadgeState} />}
        onBack={() => navigation.goBack()}
        backAccessibilityLabel="Back to timeline"
        rightSlot={
          <View style={[styles.headerActions, { gap: spacing.gutterXs }]}>
            <Button
              variant="icon"
              icon="create-outline"
              accessibilityLabel="Edit memory"
              onPress={() => navigation.navigate("EditMemory", { memoryId })}
            />
            <Button
              variant="icon"
              icon="trash-outline"
              accessibilityLabel="Delete memory"
              onPress={() => setShowDeleteDialog(true)}
            />
          </View>
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          paddingHorizontal: spacing.pageMargin,
          paddingVertical: spacing.gutterLg,
          gap: spacing.gutterLg,
          paddingBottom: spacing.section,
        }}
      >
        {/* Photo Gallery Preview (Tappable -> Full-Screen Photo Viewer) */}
        {photos.length > 0 && activePhoto ? (
          <View style={{ gap: spacing.gutterSm }}>
            <Pressable
              onPress={() =>
                navigation.navigate("MemoryViewer", {
                  memoryId,
                  initialPhotoIndex: activePhotoIndex,
                })
              }
              accessibilityRole="button"
              accessibilityLabel={`Open photo ${activePhotoIndex + 1} of ${photos.length} full screen`}
              style={[
                styles.heroPhotoWrap,
                {
                  borderRadius: radius.default,
                  borderColor: colors.outlineVariant,
                },
              ]}
            >
              <Image
                source={{ uri: activePhoto.file_path }}
                contentFit="cover"
                transition={180}
                style={styles.heroPhoto}
              />

              <View
                style={[
                  styles.photoCounterPill,
                  {
                    backgroundColor: colors.inverseSurface,
                    borderRadius: radius.full,
                    paddingHorizontal: spacing.gutterSm,
                    paddingVertical: spacing.gutterXs,
                  },
                ]}
              >
                <Ionicons
                  name="images-outline"
                  size={14}
                  color={colors.inverseOnSurface}
                />
                <AppText variant="monoSm" color={colors.inverseOnSurface}>
                  {activePhotoIndex + 1} / {photos.length}
                </AppText>
              </View>
            </Pressable>

            {photos.length > 1 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={[
                  styles.thumbStrip,
                  { gap: spacing.gutterSm },
                ]}
              >
                {photos.map((photo, index) => {
                  const isActive = index === activePhotoIndex;
                  return (
                    <Pressable
                      key={photo.id}
                      onPress={() => setActivePhotoIndex(index)}
                      accessibilityRole="button"
                      accessibilityLabel={`Select photo ${index + 1}`}
                      style={[
                        styles.thumbItem,
                        {
                          borderRadius: radius.sm,
                          borderColor: isActive
                            ? colors.primary
                            : colors.outlineVariant,
                          borderWidth: isActive ? 2 : 1,
                          opacity: isActive ? 1 : 0.78,
                        },
                      ]}
                    >
                      <Image
                        source={{
                          uri: photo.thumbnail_path || photo.file_path,
                        }}
                        contentFit="cover"
                        style={styles.fullImage}
                      />
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}
          </View>
        ) : (
          <Card variant="tinted" style={styles.noPhotoCard}>
            <Ionicons
              name="images-outline"
              size={24}
              color={colors.onSurfaceVariant}
            />
            <AppText variant="bodyMd" color={colors.onSurfaceVariant}>
              No photos attached to this entry.
            </AppText>
          </Card>
        )}

        {/* Date, Category, Title & Journal Body */}
        <View style={{ gap: spacing.gutterSm }}>
          <View style={styles.metaRow}>
            <AppText variant="monoSm" color={colors.onSurfaceVariant}>
              {formatMemoryDate(memory.memory_date)}
            </AppText>

            <Chip
              label={memory.category}
              selected
              iconColor={CATEGORY_COLORS[memory.category]}
              onPress={() =>
                navigation.navigate("CategoryMemories", {
                  category: memory.category,
                })
              }
            />
          </View>

          <AppText variant="headlineLg">{memory.title}</AppText>

          <AppText variant="bodyMd" color={colors.onSurfaceVariant}>
            {memory.description?.trim() || "No journal notes added."}
          </AppText>
        </View>

        {/* Location Map Card matching memory_details/code.html */}
        {memory.latitude !== null && memory.longitude !== null ? (
          <Card variant="tinted" style={styles.locationCard}>
            <View style={styles.miniMapBox}>
              <MapView
                style={StyleSheet.absoluteFill}
                liteMode={Platform.OS === "android"}
                scrollEnabled={false}
                zoomEnabled={false}
                rotateEnabled={false}
                pitchEnabled={false}
                customMapStyle={
                  mode === "dark" ? DARK_MAP_STYLE : LIGHT_MAP_STYLE
                }
                initialRegion={{
                  latitude: memory.latitude,
                  longitude: memory.longitude,
                  latitudeDelta: 0.015,
                  longitudeDelta: 0.015,
                }}
              >
                <Marker
                  coordinate={{
                    latitude: memory.latitude,
                    longitude: memory.longitude,
                  }}
                  pinColor={CATEGORY_COLORS[memory.category] || colors.primary}
                />
              </MapView>
            </View>

            <View
              style={[
                styles.locationFooter,
                {
                  padding: spacing.gutterLg,
                  gap: spacing.gutterSm,
                },
              ]}
            >
              <View style={styles.locationMeta}>
                <AppText variant="titleMd" numberOfLines={1}>
                  {memory.location_name?.trim() || "Pinned location"}
                </AppText>
                <AppText
                  variant="monoSm"
                  color={colors.tertiary}
                  numberOfLines={1}
                >
                  {formatCoordinates(memory.latitude, memory.longitude)}
                </AppText>
              </View>

              <Button
                variant="secondary"
                title="Open map"
                onPress={() =>
                  navigation.navigate("MainTabs", { screen: "Map" })
                }
                style={shadows.none}
              />
            </View>
          </Card>
        ) : null}
      </ScrollView>

      {/* Delete Confirmation Dialog */}
      <Dialog
        visible={showDeleteDialog}
        title="Delete memory?"
        message={`"${memory.title}" will be permanently removed from this device and queued for removal on sync.`}
        confirmLabel="Delete permanently"
        cancelLabel="Cancel"
        destructive
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setShowDeleteDialog(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
  },
  scroll: {
    flex: 1,
  },
  heroPhotoWrap: {
    width: "100%",
    height: 224,
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
  },
  heroPhoto: {
    width: "100%",
    height: "100%",
  },
  photoCounterPill: {
    position: "absolute",
    bottom: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  thumbStrip: {
    flexDirection: "row",
    alignItems: "center",
  },
  thumbItem: {
    width: 64,
    height: 64,
    overflow: "hidden",
  },
  fullImage: {
    width: "100%",
    height: "100%",
  },
  noPhotoCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  locationCard: {
    padding: 0,
    overflow: "hidden",
  },
  miniMapBox: {
    height: 136,
    width: "100%",
  },
  locationFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  locationMeta: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
});
