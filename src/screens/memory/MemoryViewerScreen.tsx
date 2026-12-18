import React, { useCallback, useEffect, useRef, useState } from "react";

import {
  ActivityIndicator,
  BackHandler,
  FlatList,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";

import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import * as Location from "expo-location";
import MapView, { Marker } from "react-native-maps";
import { Ionicons } from "@expo/vector-icons";
import BottomSheet, { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import AppButton from "../../components/common/AppButton";
import AppDialog from "../../components/common/AppDialog";
import AppText from "../../components/common/AppText";
import BottomSheetWrapper from "../../components/common/BottomSheetWrapper";
import Chip from "../../components/common/Chip";
import FloatingButton from "../../components/common/FloatingButton";
import { CATEGORY_COLORS, CATEGORY_ICONS } from "../../constants/categories";
import { DARK_MAP_STYLE, LIGHT_MAP_STYLE } from "../../constants/mapStyles";
import { RADIUS } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import {
  deleteMemory,
  getMemoryById,
  getMemoryPhotos,
} from "../../database/repositories/memoryRepository";
import type { RootStackParamList } from "../../navigation/navigationTypes";
import {
  triggerConfirmHaptic,
  triggerImpactHaptic,
} from "../../services/haptics";
import type { Memory, MemoryPhoto } from "../../types/memory";

type Props = NativeStackScreenProps<RootStackParamList, "MemoryViewer">;

function formatLongDate(dateString: string): string {
  const [year, month, day] = dateString.split("-").map(Number);

  if (!year || !month || !day) {
    return dateString;
  }

  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

type ZoomableSlideProps = {
  uri: string;
  width: number;
  height: number;
  backdropOpacity: SharedValue<number>;
  onZoomChange: (zoomed: boolean) => void;
  onToggleControls: () => void;
  onSwipeDownDismiss: () => void;
  onSwipeUpInfo: () => void;
};

function ZoomablePhotoSlide({
  uri,
  width,
  height,
  backdropOpacity,
  onZoomChange,
  onToggleControls,
  onSwipeDownDismiss,
  onSwipeUpInfo,
}: ZoomableSlideProps) {
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);

  const pinchGesture = Gesture.Pinch()
    .onUpdate((event) => {
      const next = Math.max(1, Math.min(4, savedScale.value * event.scale));
      scale.value = next;
    })
    .onEnd(() => {
      if (scale.value <= 1.05) {
        scale.value = withSpring(1);
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
        savedScale.value = 1;
        savedX.value = 0;
        savedY.value = 0;
        runOnJS(onZoomChange)(false);
      } else {
        savedScale.value = scale.value;
        runOnJS(onZoomChange)(true);
      }
    });

  // ActiveOffsetY lets horizontal FlatList swipes pass through when not zoomed.
  const panGesture = Gesture.Pan()
    .activeOffsetY([-14, 14])
    .onUpdate((event) => {
      if (scale.value > 1.05) {
        const maxX = ((scale.value - 1) * width) / 2;
        const maxY = ((scale.value - 1) * height) / 2;
        translateX.value = Math.max(
          -maxX,
          Math.min(maxX, savedX.value + event.translationX),
        );
        translateY.value = Math.max(
          -maxY,
          Math.min(maxY, savedY.value + event.translationY),
        );
        return;
      }

      if (event.translationY > 0) {
        translateY.value = event.translationY;
        backdropOpacity.value = interpolate(
          event.translationY,
          [0, 220],
          [1, 0.15],
          Extrapolation.CLAMP,
        );
      }
    })
    .onEnd((event) => {
      if (scale.value > 1.05) {
        savedX.value = translateX.value;
        savedY.value = translateY.value;
        return;
      }

      if (event.translationY > 110 || event.velocityY > 650) {
        runOnJS(onSwipeDownDismiss)();
        return;
      }

      if (event.translationY < -75 || event.velocityY < -650) {
        translateY.value = withSpring(0);
        backdropOpacity.value = withTiming(1, { duration: 150 });
        runOnJS(onSwipeUpInfo)();
        return;
      }

      translateY.value = withSpring(0);
      backdropOpacity.value = withTiming(1, { duration: 150 });
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (scale.value > 1.1) {
        scale.value = withSpring(1);
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
        savedScale.value = 1;
        savedX.value = 0;
        savedY.value = 0;
        runOnJS(onZoomChange)(false);
      } else {
        scale.value = withSpring(2.5);
        savedScale.value = 2.5;
        runOnJS(onZoomChange)(true);
      }
    });

  const singleTap = Gesture.Tap()
    .numberOfTaps(1)
    .onEnd(() => {
      runOnJS(onToggleControls)();
    });

  const composed = Gesture.Simultaneous(
    pinchGesture,
    panGesture,
    Gesture.Exclusive(doubleTap, singleTap),
  );

  const imageAnimatedStyle = useAnimatedStyle(() => {
    const dismissScale =
      scale.value <= 1.05 && translateY.value > 0
        ? interpolate(translateY.value, [0, 240], [1, 0.84], Extrapolation.CLAMP)
        : 1;

    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { scale: scale.value * dismissScale },
      ],
    };
  });

  return (
    <GestureDetector gesture={composed}>
      <Animated.View style={[{ width, height }, styles.slideCenter]}>
        <Animated.View style={[styles.slideCenter, imageAnimatedStyle]}>
          <Image
            source={{ uri }}
            contentFit="contain"
            cachePolicy="memory-disk"
            style={{ width, height }}
          />
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

export default function MemoryViewerScreen({ route, navigation }: Props) {
  const { memoryId, initialPhotoIndex = 0 } = route.params;
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { mode, theme } = useTheme();
  const reducedMotion = useReducedMotion();

  const infoSheetRef = useRef<BottomSheet>(null);
  const flatListRef = useRef<FlatList<MemoryPhoto>>(null);

  const [memory, setMemory] = useState<Memory | null>(null);
  const [photos, setPhotos] = useState<MemoryPhoto[]>([]);
  const [currentIndex, setCurrentIndex] = useState(initialPhotoIndex);
  const [isLoading, setIsLoading] = useState(true);
  const [isZoomed, setIsZoomed] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [infoSheetOpen, setInfoSheetOpen] = useState(false);
  const [resolvedAddress, setResolvedAddress] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const backdropOpacity = useSharedValue(1);
  const entryScale = useSharedValue(reducedMotion ? 1 : 0.92);

  useEffect(() => {
    if (!reducedMotion) {
      entryScale.value = withTiming(1, { duration: 200 });
    }
  }, [entryScale, reducedMotion]);

  const loadMemoryData = useCallback(async () => {
    try {
      const [memoryRow, photoRows] = await Promise.all([
        getMemoryById(memoryId),
        getMemoryPhotos(memoryId),
      ]);

      setMemory(memoryRow);
      setPhotos(photoRows);

      if (
        memoryRow &&
        memoryRow.latitude !== null &&
        memoryRow.longitude !== null
      ) {
        if (memoryRow.location_name) {
          setResolvedAddress(memoryRow.location_name);
        } else {
          try {
            const geocoded = await Location.reverseGeocodeAsync({
              latitude: memoryRow.latitude,
              longitude: memoryRow.longitude,
            });
            const place = geocoded[0];
            if (place) {
              const formatted = [
                place.name,
                place.city || place.subregion,
                place.region,
                place.country,
              ]
                .filter(Boolean)
                .join(", ");
              setResolvedAddress(formatted || null);
            }
          } catch {
            // Offline or geocoder unavailable; coordinates still display.
          }
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, [memoryId]);

  useFocusEffect(
    useCallback(() => {
      void loadMemoryData();
    }, [loadMemoryData]),
  );

  // Android Back button closes the info sheet first if open.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (infoSheetOpen) {
          infoSheetRef.current?.close();
          return true;
        }
        return false;
      });

      return () => sub.remove();
    }, [infoSheetOpen]),
  );

  const openInfoSheet = useCallback(() => {
    void triggerImpactHaptic("light");
    setInfoSheetOpen(true);
    infoSheetRef.current?.snapToIndex(0);
  }, []);

  const handleShare = async () => {
    if (!memory) {
      return;
    }

    await Share.share({
      message: `${memory.title} (${memory.memory_date})\n${memory.description || ""}`.trim(),
    });
  };

  const handleDelete = async () => {
    setShowDeleteDialog(false);
    await deleteMemory(memoryId);
    void triggerConfirmHaptic();
    navigation.goBack();
  };

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
    transform: [{ scale: entryScale.value }],
  }));

  return (
    <Animated.View style={[styles.root, backdropStyle]}>
      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#FFFFFF" />
        </View>
      ) : photos.length > 0 ? (
        <FlatList
          ref={flatListRef}
          data={photos}
          horizontal
          pagingEnabled
          scrollEnabled={!isZoomed}
          initialScrollIndex={Math.min(initialPhotoIndex, photos.length - 1)}
          getItemLayout={(_data, index) => ({
            length: width,
            offset: width * index,
            index,
          })}
          keyExtractor={(item) => String(item.id)}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(event) => {
            const index = Math.round(
              event.nativeEvent.contentOffset.x / width,
            );
            setCurrentIndex(index);
          }}
          renderItem={({ item }) => (
            <ZoomablePhotoSlide
              uri={item.file_path}
              width={width}
              height={height}
              backdropOpacity={backdropOpacity}
              onZoomChange={setIsZoomed}
              onToggleControls={() => setControlsVisible((prev) => !prev)}
              onSwipeDownDismiss={() => navigation.goBack()}
              onSwipeUpInfo={openInfoSheet}
            />
          )}
        />
      ) : (
        <Pressable
          style={styles.center}
          onPress={() => setControlsVisible((prev) => !prev)}
        >
          <View
            style={[
              styles.noPhotoCard,
              { backgroundColor: theme.surfaceContainer },
            ]}
          >
            {memory ? (
              <>
                <Ionicons
                  name={CATEGORY_ICONS[memory.category]}
                  size={36}
                  color={CATEGORY_COLORS[memory.category]}
                />
                <AppText variant="titleLarge" style={styles.noPhotoTitle}>
                  {memory.title}
                </AppText>
                <AppText
                  variant="bodyMedium"
                  color={theme.onSurfaceVariant}
                  style={styles.noPhotoTitle}
                >
                  {memory.description || "No photos attached to this memory."}
                </AppText>
              </>
            ) : (
              <AppText color="#FFFFFF">Memory not found.</AppText>
            )}
          </View>
        </Pressable>
      )}

      {/* TOP OVERLAY CONTROLS */}
      {controlsVisible ? (
        <View
          pointerEvents="box-none"
          style={[
            styles.topBar,
            {
              paddingTop: Math.max(insets.top, 12) + 4,
            },
          ]}
        >
          <FloatingButton
            icon="arrow-back"
            accessibilityLabel="Close photo viewer"
            onPress={() => navigation.goBack()}
          />

          {photos.length > 1 ? (
            <View style={styles.counterBadge}>
              <AppText variant="labelLarge" color="#FFFFFF">
                {currentIndex + 1} / {photos.length}
              </AppText>
            </View>
          ) : (
            <View />
          )}

          <View style={styles.topActions}>
            <FloatingButton
              icon="share-outline"
              accessibilityLabel="Share memory"
              onPress={() => void handleShare()}
            />
            <FloatingButton
              icon="create-outline"
              accessibilityLabel="Edit memory"
              onPress={() =>
                navigation.navigate("EditMemory", { memoryId })
              }
            />
            <FloatingButton
              icon="trash-outline"
              accessibilityLabel="Delete memory"
              onPress={() => setShowDeleteDialog(true)}
            />
          </View>
        </View>
      ) : null}

      {/* BOTTOM OVERLAY HINT + INFO TRIGGER */}
      {controlsVisible && memory ? (
        <View
          pointerEvents="box-none"
          style={[
            styles.bottomBar,
            { paddingBottom: Math.max(insets.bottom, 16) },
          ]}
        >
          <Pressable
            onPress={openInfoSheet}
            accessibilityRole="button"
            accessibilityLabel="Open memory details sheet"
            style={styles.infoPill}
          >
            <View
              style={[
                styles.dot,
                { backgroundColor: CATEGORY_COLORS[memory.category] },
              ]}
            />
            <AppText
              variant="labelLarge"
              color="#FFFFFF"
              numberOfLines={1}
              style={styles.bottomTitle}
            >
              {memory.title}
            </AppText>
            <Ionicons name="chevron-up" size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      ) : null}

      {/* INFO SHEET (SWIPE UP OR TAP BOTTOM PILL) */}
      <BottomSheetWrapper
        ref={infoSheetRef}
        index={-1}
        snapPoints={["48%", "84%"]}
        enablePanDownToClose
        onChange={(index) => setInfoSheetOpen(index >= 0)}
      >
        <BottomSheetScrollView
          contentContainerStyle={[
            styles.sheetContent,
            { paddingBottom: Math.max(insets.bottom, 20) },
          ]}
        >
          {memory ? (
            <>
              <View style={styles.sheetHeader}>
                <Chip
                  label={memory.category}
                  dotColor={CATEGORY_COLORS[memory.category]}
                  selected
                  onPress={() => undefined}
                />
                <AppText variant="caption" color={theme.onSurfaceVariant}>
                  {formatLongDate(memory.memory_date)}
                </AppText>
              </View>

              <AppText variant="titleLarge">{memory.title}</AppText>

              <AppText variant="bodyLarge" color={theme.onSurfaceVariant}>
                {memory.description || "No description added."}
              </AppText>

              {memory.latitude !== null && memory.longitude !== null ? (
                <View style={styles.locationBlock}>
                  <View style={styles.addressRow}>
                    <Ionicons
                      name="location-outline"
                      size={18}
                      color={theme.primary}
                    />
                    <AppText variant="bodyMedium" style={styles.addressText}>
                      {resolvedAddress ||
                        `${memory.latitude.toFixed(5)}, ${memory.longitude.toFixed(5)}`}
                    </AppText>
                  </View>

                  <View
                    style={[
                      styles.miniMapContainer,
                      { borderColor: theme.outlineVariant },
                    ]}
                  >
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
                        latitudeDelta: 0.01,
                        longitudeDelta: 0.01,
                      }}
                    >
                      <Marker
                        coordinate={{
                          latitude: memory.latitude,
                          longitude: memory.longitude,
                        }}
                        pinColor={CATEGORY_COLORS[memory.category]}
                      />
                    </MapView>
                  </View>
                </View>
              ) : null}

              <View style={styles.sheetActions}>
                <AppButton
                  title="Edit Memory"
                  icon="create-outline"
                  onPress={() => {
                    infoSheetRef.current?.close();
                    navigation.navigate("EditMemory", { memoryId });
                  }}
                />
                <AppButton
                  title="Full Details"
                  variant="tonal"
                  icon="document-text-outline"
                  onPress={() => {
                    infoSheetRef.current?.close();
                    navigation.navigate("MemoryDetails", { memoryId });
                  }}
                />
              </View>
            </>
          ) : null}
        </BottomSheetScrollView>
      </BottomSheetWrapper>

      <AppDialog
        visible={showDeleteDialog}
        title="Delete memory?"
        message="This memory will be deleted locally and queued for sync."
        confirmLabel="Delete"
        destructive
        onConfirm={() => void handleDelete()}
        onCancel={() => setShowDeleteDialog(false)}
      />
    </Animated.View>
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
    padding: 24,
  },
  slideCenter: {
    alignItems: "center",
    justifyContent: "center",
  },
  noPhotoCard: {
    borderRadius: RADIUS.xl,
    padding: 24,
    alignItems: "center",
    gap: 10,
    maxWidth: 320,
  },
  noPhotoTitle: {
    textAlign: "center",
  },
  topBar: {
    position: "absolute",
    top: 0,
    left: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  topActions: {
    flexDirection: "row",
    gap: 8,
  },
  counterBadge: {
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  bottomBar: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 0,
    alignItems: "center",
  },
  infoPill: {
    minHeight: 48,
    maxWidth: "90%",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
    backgroundColor: "rgba(0, 0, 0, 0.62)",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  bottomTitle: {
    flexShrink: 1,
  },
  sheetContent: {
    padding: 20,
    gap: 14,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  locationBlock: {
    gap: 10,
    marginTop: 4,
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  addressText: {
    flex: 1,
  },
  miniMapContainer: {
    height: 150,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: "hidden",
  },
  sheetActions: {
    gap: 10,
    marginTop: 6,
  },
});
