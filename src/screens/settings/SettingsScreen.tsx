import React, { useCallback, useEffect, useState } from "react";

import { ScrollView, StyleSheet, View } from "react-native";

import ScreenContainer from "../../components/common/ScreenContainer";
import AppText from "../../components/common/AppText";
import AppCard from "../../components/common/AppCard";
import AppButton from "../../components/common/AppButton";

import { useTheme } from "../../context/ThemeContext";

import {
  createMemory,
  getAllMemories,
  updateMemory,
  deleteMemory,
} from "../../database/repositories/memoryRepository";

import type { Memory } from "../../types/memory";

export default function SettingsScreen() {
  const { mode, theme, toggleTheme } = useTheme();

  const [memories, setMemories] = useState<Memory[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load all active memories from SQLite.
  const loadMemories = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const result = await getAllMemories();

      setMemories(result);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to load memories.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initialize the database when Settings is opened.
  useEffect(() => {
    void loadMemories();
  }, [loadMemories]);

  // CREATE
  const handleCreateSample = async () => {
    try {
      setError(null);

      await createMemory({
        title: "My First Memory",
        description: "This is my first memory saved using SQLite.",
        memory_date: new Date().toISOString().slice(0, 10),
        category: "Travel",
        latitude: null,
        longitude: null,
        location_name: null,
      });

      await loadMemories();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to create memory.",
      );
    }
  };

  // UPDATE
  const handleUpdateMemory = async () => {
    try {
      if (memories.length === 0) {
        setError("Create a memory before updating.");
        return;
      }

      setError(null);

      const latestMemory = memories[0];

      await updateMemory(latestMemory.id, {
        title: "My Updated Memory",
        description: "This memory was successfully updated in SQLite.",
      });

      await loadMemories();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to update memory.",
      );
    }
  };

  // SOFT DELETE
  const handleDeleteMemory = async () => {
    try {
      if (memories.length === 0) {
        setError("There are no memories to delete.");
        return;
      }

      setError(null);

      const latestMemory = memories[0];

      await deleteMemory(latestMemory.id);

      await loadMemories();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to delete memory.",
      );
    }
  };

  return (
    <ScreenContainer style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <AppText variant="title">Settings</AppText>

        <AppCard>
          <AppText variant="subtitle">Appearance</AppText>

          <AppText color={theme.muted}>Current theme: {mode}</AppText>

          <AppButton
            title={
              mode === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"
            }
            onPress={toggleTheme}
            style={styles.button}
          />
        </AppCard>

        <AppCard>
          <AppText variant="subtitle">Database Testing</AppText>

          <AppText color={theme.muted}>
            Test our SQLite database and repository functions using sample
            memories.
          </AppText>

          <AppButton
            title="Create Sample Memory"
            onPress={() => void handleCreateSample()}
            style={styles.button}
          />

          <AppButton
            title="Refresh Saved Memories"
            variant="outline"
            onPress={() => void loadMemories()}
            style={styles.button}
          />

          <AppButton
            title="Update Newest Memory"
            variant="outline"
            onPress={() => void handleUpdateMemory()}
            style={styles.button}
          />

          <AppButton
            title="Soft Delete Newest Memory"
            variant="outline"
            onPress={() => void handleDeleteMemory()}
            style={styles.button}
          />

          <View style={styles.resultContainer}>
            <AppText variant="subtitle">Database Results</AppText>

            {isLoading && (
              <AppText color={theme.muted}>Loading memories...</AppText>
            )}

            {error && <AppText color={theme.danger}>{error}</AppText>}

            <AppText color={theme.primary}>
              Total active memories: {memories.length}
            </AppText>

            {memories.map((memory) => (
              <View
                key={memory.id}
                style={[
                  styles.memoryItem,
                  {
                    borderBottomColor: theme.border,
                  },
                ]}
              >
                <AppText variant="subtitle">{memory.title}</AppText>

                <AppText color={theme.muted}>{memory.description}</AppText>

                <AppText variant="caption" color={theme.muted}>
                  Category: {memory.category}
                </AppText>

                <AppText variant="caption" color={theme.muted}>
                  ID: {memory.id}
                </AppText>

                <AppText variant="caption" color={theme.primary}>
                  Sync status: {memory.sync_status}
                </AppText>
              </View>
            ))}

            {!isLoading && !error && memories.length === 0 && (
              <AppText color={theme.muted}>
                No memories found. Create a sample memory to test the database.
              </AppText>
            )}
          </View>
        </AppCard>

        <AppCard>
          <AppText variant="subtitle">Synchronization</AppText>

          <AppText color={theme.muted}>
            Backend synchronization will be implemented in Phase 12.
          </AppText>
        </AppCard>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screen: {
    padding: 0,
  },
  content: {
    paddingBottom: 30,
  },
  button: {
    marginTop: 12,
  },
  resultContainer: {
    marginTop: 24,
    gap: 12,
  },
  memoryItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 5,
  },
});
