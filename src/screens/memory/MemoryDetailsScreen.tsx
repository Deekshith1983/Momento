import React, { useCallback, useState } from "react";

import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { useFocusEffect } from "@react-navigation/native";

import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import ScreenContainer from "../../components/common/ScreenContainer";
import AppText from "../../components/common/AppText";
import AppCard from "../../components/common/AppCard";
import AppButton from "../../components/common/AppButton";

import type { RootStackParamList } from "../../navigation/navigationTypes";

import {
  getMemoryById,
  getMemoryPhotos,
} from "../../database/repositories/memoryRepository";

import type { Memory, MemoryPhoto } from "../../types/memory";

type Props = NativeStackScreenProps<RootStackParamList, "MemoryDetails">;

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

  const [memory, setMemory] = useState<Memory | null>(null);
  const [photos, setPhotos] = useState<MemoryPhoto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadMemoryDetails = useCallback(async () => {
    try {
      setError("");

      const [memoryResult, photoResult] = await Promise.all([
        getMemoryById(memoryId),
        getMemoryPhotos(memoryId),
      ]);

      setMemory(memoryResult);
      setPhotos(photoResult);
    } catch (error) {
      console.error("Memory details loading error:", error);
      setError("Unable to load this memory.");
    } finally {
      setIsLoading(false);
    }
  }, [memoryId]);

  useFocusEffect(
    useCallback(() => {
      loadMemoryDetails();
    }, [loadMemoryDetails]),
  );

  if (isLoading) {
    return (
      <ScreenContainer style={styles.centered}>
        <ActivityIndicator size="large" />
        <AppText>Loading memory...</AppText>
      </ScreenContainer>
    );
  }

  if (error || !memory) {
    return (
      <ScreenContainer style={styles.centered}>
        <AppText variant="subtitle">{error || "Memory not found."}</AppText>

        <AppButton title="Go Back" onPress={() => navigation.goBack()} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <AppText variant="title">{memory.title}</AppText>

        <AppCard>
          <AppText color="#697386">
            {formatMemoryDate(memory.memory_date)}
          </AppText>

          <AppText variant="subtitle">{memory.category}</AppText>

          {memory.description ? (
            <AppText>{memory.description}</AppText>
          ) : (
            <AppText color="#697386">No description added.</AppText>
          )}
        </AppCard>

        <AppText variant="subtitle">Photos</AppText>

        {photos.length > 0 ? (
          <View style={styles.photoGrid}>
            {photos.map((photo) => (
              <Image
                key={photo.id}
                source={{ uri: photo.file_path }}
                style={styles.photo}
                resizeMode="cover"
              />
            ))}
          </View>
        ) : (
          <AppCard>
            <AppText color="#697386">No photos added to this memory.</AppText>
          </AppCard>
        )}

        <AppText variant="subtitle">Location</AppText>

        {memory.latitude !== null && memory.longitude !== null ? (
          <AppCard>
            <AppText>Latitude: {memory.latitude.toFixed(6)}</AppText>

            <AppText>Longitude: {memory.longitude.toFixed(6)}</AppText>
          </AppCard>
        ) : (
          <AppCard>
            <AppText color="#697386">
              No location saved for this memory.
            </AppText>
          </AppCard>
        )}

        <AppButton
          title="Edit Memory"
          onPress={() =>
            navigation.navigate("EditMemory", {
              memoryId,
            })
          }
        />
      </ScrollView>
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
  content: {
    gap: 16,
    paddingBottom: 24,
  },
  photoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  photo: {
    width: "48%",
    height: 150,
    borderRadius: 12,
  },
});
