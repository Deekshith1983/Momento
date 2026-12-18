import React, { useCallback, useMemo, useRef, useState } from "react";

import { ActivityIndicator, SectionList, StyleSheet, View } from "react-native";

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

import { getMemoriesPage } from "../../database/repositories/memoryRepository";

import type { Memory } from "../../types/memory";

type NavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, "Timeline">,
  NativeStackNavigationProp<RootStackParamList>
>;

type MemorySection = {
  title: string;
  data: Memory[];
};

const PAGE_SIZE = 20;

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

export default function TimelineScreen() {
  const navigation = useNavigation<NavigationProp>();

  const [memories, setMemories] = useState<Memory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState("");

  const loadingMoreRef = useRef(false);

  const loadInitialMemories = useCallback(async () => {
    try {
      setError("");
      setIsLoading(true);
      setHasMore(true);
      loadingMoreRef.current = false;

      const result = await getMemoriesPage(PAGE_SIZE, 0);

      setMemories(result);
      setHasMore(result.length === PAGE_SIZE);
    } catch (error) {
      console.error("Timeline loading error:", error);
      setError("Unable to load memories. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshMemories = useCallback(async () => {
    try {
      setError("");
      setIsRefreshing(true);
      loadingMoreRef.current = false;

      const result = await getMemoriesPage(PAGE_SIZE, 0);

      setMemories(result);
      setHasMore(result.length === PAGE_SIZE);
    } catch (error) {
      console.error("Timeline refresh error:", error);
      setError("Unable to refresh memories.");
    } finally {
      setIsRefreshing(false);
    }
  }, []);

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
      const result = await getMemoriesPage(PAGE_SIZE, memories.length);

      setMemories((previous) => [...previous, ...result]);
      setHasMore(result.length === PAGE_SIZE);
    } catch (error) {
      console.error("Loading more memories error:", error);
      setError("Unable to load more memories.");
    } finally {
      loadingMoreRef.current = false;
      setIsLoadingMore(false);
    }
  }, [memories.length, isLoading, isRefreshing, isLoadingMore, hasMore, error]);

  useFocusEffect(
    useCallback(() => {
      loadInitialMemories();
    }, [loadInitialMemories]),
  );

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

            <AppText color="#697386">{item.category}</AppText>

            {item.description ? <AppText>{item.description}</AppText> : null}

            <AppButton
              title="View Memory"
              onPress={() => openMemoryDetails(item.id)}
            />
          </AppCard>
        )}
        ListEmptyComponent={
          <AppCard>
            <AppText variant="subtitle">No memories yet</AppText>

            <AppText color="#697386">
              Create your first memory to see it here.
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
