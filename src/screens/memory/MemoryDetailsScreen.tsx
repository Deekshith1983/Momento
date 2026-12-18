import React, { useCallback, useState } from "react";

import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";

import ScreenContainer from "../../components/common/ScreenContainer";
import AppText from "../../components/common/AppText";
import AppCard from "../../components/common/AppCard";
import AppButton from "../../components/common/AppButton";
import AppDialog from "../../components/common/AppDialog";

import { useTheme } from "../../context/ThemeContext";
import type { RootStackParamList } from "../../navigation/navigationTypes";

import {
  deleteMemory,
  getMemoryById,
  getMemoryPhotos,
} from "../../database/repositories/memoryRepository";

import type { Memory, MemoryCategory, MemoryPhoto } from "../../types/memory";

type Props = NativeStackScreenProps<RootStackParamList, "MemoryDetails">;

const CATEGORY_COLORS: Record<MemoryCategory, string> = {
  Travel: "#2196F3",
  Family: "#E91E63",
  Milestone: "#9C27B0",
  Food: "#FF9800",
  Other: "#607D8B",
};

function formatMemoryDate(dateString: string): string {
  const [year, month, day] = dateString.split("-").map(Number);

  if (!year || !month || !day) {
    return dateString;
  }

  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function MemoryDetailsScreen({ route, navigation }: Props) {
  const { memoryId } = route.params;
  const { theme } = useTheme();

  const [memory, setMemory] = useState<Memory | null>(null);
  const [photos, setPhotos] = useState<MemoryPhoto[]>([]);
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
      navigation.goBack();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete this memory.",
      );
    }
  }

  if (isLoading) {
    return (
      <ScreenContainer
        edges={["bottom", "left", "right"]}
        style={styles.centered}
      >
        <ActivityIndicator size="large" color={theme.primary} />
        <AppText color={theme.onSurfaceVariant}>Loading memory...</AppText>
      </ScreenContainer>
    );
  }

  if (error || !memory) {
    return (
      <ScreenContainer
        edges={["bottom", "left", "right"]}
        style={styles.centered}
      >
        <AppText variant="subtitle">{error || "Memory not found."}</AppText>

        <AppButton title="Go Back" onPress={() => navigation.goBack()} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={["bottom", "left", "right"]} style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerBlock}>
          <View style={styles.badgeRow}>
            <View
              style={[
                styles.categoryBadge,
                { backgroundColor: theme.surfaceContainer },
              ]}
            >
              <View
                style={[
                  styles.categoryDot,
                  { backgroundColor: CATEGORY_COLORS[memory.category] },
                ]}
              />
              <AppText
                variant="labelMedium"
                color={CATEGORY_COLORS[memory.category]}
              >
                {memory.category}
              </AppText>
            </View>

            <View style={styles.syncBadge}>
              <Ionicons
                name={
                  memory.sync_status === "synced"
                    ? "checkmark-circle-outline"
                    : "time-outline"
                }
                size={15}
                color={
                  memory.sync_status === "synced"
                    ? theme.success
                    : theme.primary
                }
              />
              <AppText
                variant="caption"
                color={
                  memory.sync_status === "synced"
                    ? theme.success
                    : theme.primary
                }
              >
                {memory.sync_status === "synced" ? "Synced" : "Pending sync"}
              </AppText>
            </View>
          </View>

          <AppText variant="headlineMedium">{memory.title}</AppText>

          <AppText variant="bodyMedium" color={theme.onSurfaceVariant}>
            {formatMemoryDate(memory.memory_date)}
          </AppText>
        </View>

        <AppCard style={styles.card}>
          <AppText variant="titleMedium">Story</AppText>

          {memory.description ? (
            <AppText variant="bodyLarge">{memory.description}</AppText>
          ) : (
            <AppText variant="bodyMedium" color={theme.onSurfaceVariant}>
              No description added.
            </AppText>
          )}
        </AppCard>

        <AppCard style={styles.card}>
          <AppText variant="titleMedium">
            Photos ({photos.length})
          </AppText>

          {photos.length > 0 ? (
            <View style={styles.photoGrid}>
              {photos.map((photo, index) => (
                <Pressable
                  key={photo.id}
                  onPress={() =>
                    navigation.navigate("MemoryViewer", {
                      memoryId,
                      initialPhotoIndex: index,
                    })
                  }
                  style={styles.photoWrapper}
                >
                  <Image
                    source={{ uri: photo.thumbnail_path || photo.file_path }}
                    style={styles.photo}
                    resizeMode="cover"
                  />
                </Pressable>
              ))}
            </View>
          ) : (
            <AppText variant="bodyMedium" color={theme.onSurfaceVariant}>
              No photos added to this memory.
            </AppText>
          )}
        </AppCard>

        <AppCard style={styles.card}>
          <AppText variant="titleMedium">Location</AppText>

          {memory.latitude !== null && memory.longitude !== null ? (
            <View style={styles.coords}>
              <AppText variant="bodyMedium">
                Latitude: {memory.latitude.toFixed(6)}
              </AppText>
              <AppText variant="bodyMedium">
                Longitude: {memory.longitude.toFixed(6)}
              </AppText>
            </View>
          ) : (
            <AppText variant="bodyMedium" color={theme.onSurfaceVariant}>
              No location saved for this memory.
            </AppText>
          )}
        </AppCard>

        <View style={styles.actions}>
          <AppButton
            title="Edit Memory"
            icon="create-outline"
            onPress={() =>
              navigation.navigate("EditMemory", {
                memoryId,
              })
            }
          />

          <AppButton
            title="Delete Memory"
            variant="danger"
            icon="trash-outline"
            onPress={() => setShowDeleteDialog(true)}
          />
        </View>
      </ScrollView>

      <AppDialog
        visible={showDeleteDialog}
        title="Delete memory?"
        message="This memory will be removed from your timeline and marked for deletion on sync."
        confirmLabel="Delete"
        destructive
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setShowDeleteDialog(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: 0,
    paddingTop: 0,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  content: {
    padding: 16,
    gap: 16,
    paddingBottom: 28,
  },
  headerBlock: {
    gap: 6,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  categoryBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
  },
  categoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  syncBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  card: {
    gap: 10,
  },
  coords: {
    gap: 4,
  },
  photoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  photoWrapper: {
    width: "48%",
    height: 150,
  },
  photo: {
    width: "100%",
    height: "100%",
    borderRadius: 12,
  },
  actions: {
    gap: 12,
    marginTop: 4,
  },
});
