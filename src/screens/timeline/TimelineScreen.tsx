import React, { useCallback, useEffect, useState } from "react";

import { ActivityIndicator, FlatList, StyleSheet, View } from "react-native";

import {
  CompositeNavigationProp,
  useNavigation,
  useFocusEffect,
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

import { getAllMemories } from "../../database/repositories/memoryRepository";

import type { Memory } from "../../types/memory";

type NavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, "Timeline">,
  NativeStackNavigationProp<RootStackParamList>
>;

export default function TimelineScreen() {
  const navigation = useNavigation<NavigationProp>();

  const [memories, setMemories] = useState<Memory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadMemories = useCallback(async () => {
    try {
      setError("");

      const result = await getAllMemories();

      setMemories(result);
    } catch (error) {
      console.error("Timeline loading error:", error);
      setError("Unable to load memories.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadMemories();
    }, [loadMemories]),
  );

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

      {error ? <AppText color="red">{error}</AppText> : null}

      <FlatList
        data={memories}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <AppCard>
            <AppText variant="subtitle">No memories yet</AppText>

            <AppText color="#697386">
              Create your first memory to see it here.
            </AppText>
          </AppCard>
        }
        renderItem={({ item }) => (
          <AppCard>
            <AppText variant="subtitle">{item.title}</AppText>

            <AppText color="#697386">{item.memory_date}</AppText>

            <AppText color="#697386">{item.category}</AppText>

            {item.description ? <AppText>{item.description}</AppText> : null}

            <AppButton
              title="View Memory"
              onPress={() =>
                navigation.navigate("MemoryDetails", {
                  memoryId: item.id,
                })
              }
            />
          </AppCard>
        )}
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
  list: {
    paddingVertical: 16,
    gap: 12,
  },
});
