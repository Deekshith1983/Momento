import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";

import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";

import AppButton from "../common/AppButton";
import AppText from "../common/AppText";
import { CATEGORY_COLORS, CATEGORY_ICONS } from "../../constants/categories";
import { RADIUS } from "../../constants/theme";
import { getMemoryPhotos } from "../../database/repositories/memoryRepository";
import { triggerSelectionHaptic } from "../../services/haptics";
import type { TimelineMemory } from "../../types/memory";

type StorySlide = {
  id: string;
  memory: TimelineMemory;
  photoUri: string | null;
};

type StoryViewerModalProps = {
  visible: boolean;
  memories: TimelineMemory[];
  onClose: () => void;
  onOpenMemory: (memoryId: string) => void;
};

const STORY_DURATION_MS = 4000;

export default function StoryViewerModal({
  visible,
  memories,
  onClose,
  onOpenMemory,
}: StoryViewerModalProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const [slides, setSlides] = useState<StorySlide[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Load all photos across every memory in the cluster.
  useEffect(() => {
    if (!visible || memories.length === 0) {
      return;
    }

    let isActive = true;

    async function buildSlides() {
      setIsLoading(true);
      setCurrentIndex(0);
      setProgress(0);

      const loadedSlides: StorySlide[] = [];

      for (const memory of memories) {
        const photos = await getMemoryPhotos(memory.id);

        if (photos.length > 0) {
          for (const photo of photos) {
            loadedSlides.push({
              id: `${memory.id}-${photo.id}`,
              memory,
              photoUri: photo.file_path,
            });
          }
        } else {
          loadedSlides.push({
            id: `${memory.id}-text`,
            memory,
            photoUri: null,
          });
        }
      }

      if (isActive) {
        setSlides(loadedSlides);
        setIsLoading(false);
      }
    }

    void buildSlides();

    return () => {
      isActive = false;
    };
  }, [visible, memories]);

  // Auto-advance timer with progress bar updates.
  useEffect(() => {
    if (!visible || isLoading || isPaused || slides.length === 0) {
      return;
    }

    const tickMs = 50;
    const step = tickMs / STORY_DURATION_MS;

    const timer = setInterval(() => {
      setProgress((prev) => {
        const next = prev + step;

        if (next >= 1) {
          if (currentIndex < slides.length - 1) {
            setCurrentIndex((idx) => idx + 1);
            return 0;
          }

          onClose();
          return 1;
        }

        return next;
      });
    }, tickMs);

    return () => clearInterval(timer);
  }, [visible, isLoading, isPaused, slides.length, currentIndex, onClose]);

  const goPrevious = () => {
    void triggerSelectionHaptic();
    setProgress(0);
    setCurrentIndex((idx) => Math.max(0, idx - 1));
  };

  const goNext = () => {
    void triggerSelectionHaptic();
    if (currentIndex < slides.length - 1) {
      setProgress(0);
      setCurrentIndex((idx) => idx + 1);
    } else {
      onClose();
    }
  };

  const activeSlide = slides[currentIndex];

  return (
    <Modal
      visible={visible}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        {isLoading || !activeSlide ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#FFFFFF" />
          </View>
        ) : (
          <Pressable
            onPress={(event) => {
              const tapX = event.nativeEvent.locationX;
              if (tapX < width * 0.35) {
                goPrevious();
              } else {
                goNext();
              }
            }}
            onLongPress={() => setIsPaused(true)}
            onPressOut={() => setIsPaused(false)}
            style={styles.stage}
          >
            {activeSlide.photoUri ? (
              <Image
                source={{ uri: activeSlide.photoUri }}
                contentFit="contain"
                cachePolicy="memory-disk"
                style={StyleSheet.absoluteFill}
              />
            ) : (
              <View style={styles.textSlide}>
                <Ionicons
                  name={CATEGORY_ICONS[activeSlide.memory.category]}
                  size={44}
                  color={CATEGORY_COLORS[activeSlide.memory.category]}
                />
                <AppText variant="titleLarge" color="#FFFFFF">
                  {activeSlide.memory.title}
                </AppText>
                {activeSlide.memory.description ? (
                  <AppText
                    variant="bodyLarge"
                    color="rgba(255,255,255,0.8)"
                    style={styles.textSlideDesc}
                  >
                    {activeSlide.memory.description}
                  </AppText>
                ) : null}
              </View>
            )}

            {/* TOP PROGRESS BARS + HEADER */}
            <View
              style={[
                styles.topOverlay,
                { paddingTop: Math.max(insets.top, 12) + 8 },
              ]}
            >
              <View style={styles.progressRow}>
                {slides.map((slide, index) => {
                  const fillWidth =
                    index < currentIndex
                      ? "100%"
                      : index === currentIndex
                        ? `${Math.round(progress * 100)}%`
                        : "0%";

                  return (
                    <View key={slide.id} style={styles.progressTrack}>
                      <View
                        style={[styles.progressFill, { width: fillWidth }]}
                      />
                    </View>
                  );
                })}
              </View>

              <View style={styles.headerRow}>
                <View style={styles.headerInfo}>
                  <View
                    style={[
                      styles.categoryDot,
                      {
                        backgroundColor:
                          CATEGORY_COLORS[activeSlide.memory.category],
                      },
                    ]}
                  />
                  <View style={styles.headerText}>
                    <AppText
                      variant="labelLarge"
                      color="#FFFFFF"
                      numberOfLines={1}
                    >
                      {activeSlide.memory.title}
                    </AppText>
                    <AppText variant="caption" color="rgba(255,255,255,0.75)">
                      {activeSlide.memory.memory_date}
                    </AppText>
                  </View>
                </View>

                <Pressable
                  onPress={onClose}
                  accessibilityRole="button"
                  accessibilityLabel="Close story"
                  style={styles.closeBtn}
                >
                  <Ionicons name="close" size={24} color="#FFFFFF" />
                </Pressable>
              </View>
            </View>

            {/* BOTTOM OPEN MEMORY CTA */}
            <View
              style={[
                styles.bottomOverlay,
                { paddingBottom: Math.max(insets.bottom, 20) },
              ]}
            >
              <AppButton
                title="Open Memory"
                variant="tonal"
                icon="open-outline"
                onPress={() => {
                  const memoryId = activeSlide.memory.id;
                  onClose();
                  onOpenMemory(memoryId);
                }}
              />
            </View>
          </Pressable>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#000000",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  stage: {
    flex: 1,
  },
  textSlide: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 12,
  },
  textSlideDesc: {
    textAlign: "center",
  },
  topOverlay: {
    position: "absolute",
    top: 0,
    left: 12,
    right: 12,
    gap: 10,
  },
  progressRow: {
    flexDirection: "row",
    gap: 4,
  },
  progressTrack: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#FFFFFF",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  categoryDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  headerText: {
    flex: 1,
  },
  closeBtn: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  bottomOverlay: {
    position: "absolute",
    left: 20,
    right: 20,
    bottom: 0,
  },
});
