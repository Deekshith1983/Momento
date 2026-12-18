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
import GorhomBottomSheet, { BottomSheetScrollView } from "@gorhom/bottom-sheet";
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

import AppText from "../../components/common/AppText";
import { BottomSheet, Button, Chip, Dialog } from "../../components/ui";
import { CATEGORY_COLORS, CATEGORY_ICONS } from "../../constants/categories";
import { DARK_MAP_STYLE, LIGHT_MAP_STYLE } from "../../constants/mapStyles";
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
  triggerSelectionHaptic,
} from "../../services/haptics";
import { darkColors } from "../../theme";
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

function formatShortDate(dateString: string): string {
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
  const { colors, mode, radius, spacing } = useTheme();
  const reducedMotion = useReducedMotion();

  const infoSheetRef = useRef<GorhomBottomSheet>(null);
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
  const entryScale = useSharedValue(reducedMotion ? 1 : 0.94);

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
            // Coordinates remain shown when offline.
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

  // Android Back closes open info sheet before exiting viewer.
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

  const jumpToPhoto = (index: number) => {
    if (photos.length === 0) {
      return;
    }
    const clamped = (index + photos.length) % photos.length;
    void triggerSelectionHaptic();
    setCurrentIndex(clamped);
    flatListRef.current?.scrollToIndex({ index: clamped, animated: true });
  };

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

  const viewerStageHeight = Math.max(320, height - 220);

  return (
    <Animated.View
      style={[
        styles.root,
        { backgroundColor: darkColors.surface },
        backdropStyle,
      ]}
    >
      {/* Top Overlay Header matching photo_viewer/code.html */}
      {controlsVisible ? (
        <View
          style={[
            styles.topBar,
            {
              paddingTop: Math.max(insets.top, spacing.gutterSm) + spacing.gutterXs,
              paddingHorizontal: spacing.pageMargin,
              paddingBottom: spacing.gutterSm,
            },
          ]}
        >
          <View style={[styles.topLeft, { gap: spacing.gutterSm }]}>
            <Pressable
              onPress={() => navigation.goBack()}
              accessibilityRole="button"
              accessibilityLabel="Close photo viewer"
              style={[
                styles.darkCircleButton,
                {
                  backgroundColor: darkColors.surfaceContainerHigh,
                  borderColor: darkColors.outlineVariant,
                },
              ]}
            >
              <Ionicons name="close" size={22} color={darkColors.onSurface} />
            </Pressable>

            <View style={styles.topTitleWrap}>
              <AppText
                variant="titleMd"
                color={darkColors.onSurface}
                numberOfLines={1}
              >
                {memory?.title || "Memory"}
              </AppText>
              <AppText variant="monoSm" color={darkColors.onSurfaceVariant}>
                {photos.length > 0
                  ? `Photo ${currentIndex + 1} of ${photos.length}`
                  : "No attached photos"}
              </AppText>
            </View>
          </View>

          <Pressable
            onPress={openInfoSheet}
            accessibilityRole="button"
            accessibilityLabel="Photo details"
            style={[
              styles.darkCircleButton,
              {
                backgroundColor: darkColors.surfaceContainerHigh,
                borderColor: darkColors.outlineVariant,
              },
            ]}
          >
            <Ionicons
              name="information-circle-outline"
              size={22}
              color={darkColors.onSurface}
            />
          </Pressable>
        </View>
      ) : null}

      {/* Main Photo Stage */}
      <View style={styles.stageWrap}>
        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={darkColors.onSurface} />
          </View>
        ) : photos.length > 0 ? (
          <>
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
                  height={viewerStageHeight}
                  backdropOpacity={backdropOpacity}
                  onZoomChange={setIsZoomed}
                  onToggleControls={() => setControlsVisible((prev) => !prev)}
                  onSwipeDownDismiss={() => navigation.goBack()}
                  onSwipeUpInfo={openInfoSheet}
                />
              )}
            />

            {controlsVisible && !isZoomed && photos.length > 1 ? (
              <>
                <Pressable
                  onPress={() => jumpToPhoto(currentIndex - 1)}
                  accessibilityRole="button"
                  accessibilityLabel="Previous photo"
                  style={[
                    styles.navArrow,
                    styles.navArrowLeft,
                    {
                      backgroundColor: darkColors.surfaceContainerHigh,
                      borderColor: darkColors.outlineVariant,
                    },
                  ]}
                >
                  <Ionicons
                    name="chevron-back"
                    size={22}
                    color={darkColors.onSurface}
                  />
                </Pressable>

                <Pressable
                  onPress={() => jumpToPhoto(currentIndex + 1)}
                  accessibilityRole="button"
                  accessibilityLabel="Next photo"
                  style={[
                    styles.navArrow,
                    styles.navArrowRight,
                    {
                      backgroundColor: darkColors.surfaceContainerHigh,
                      borderColor: darkColors.outlineVariant,
                    },
                  ]}
                >
                  <Ionicons
                    name="chevron-forward"
                    size={22}
                    color={darkColors.onSurface}
                  />
                </Pressable>
              </>
            ) : null}
          </>
        ) : (
          <Pressable
            style={styles.center}
            onPress={() => setControlsVisible((prev) => !prev)}
          >
            <View
              style={[
                styles.noPhotoCard,
                {
                  backgroundColor: darkColors.surfaceContainer,
                  borderRadius: radius.default,
                },
              ]}
            >
              {memory ? (
                <>
                  <Ionicons
                    name={CATEGORY_ICONS[memory.category]}
                    size={36}
                    color={CATEGORY_COLORS[memory.category]}
                  />
                  <AppText
                    variant="headlineMd"
                    color={darkColors.onSurface}
                    style={styles.centerText}
                  >
                    {memory.title}
                  </AppText>
                  <AppText
                    variant="bodyMd"
                    color={darkColors.onSurfaceVariant}
                    style={styles.centerText}
                  >
                    {memory.description || "No photos attached to this memory."}
                  </AppText>
                </>
              ) : (
                <AppText variant="bodyMd" color={darkColors.onSurface}>
                  Memory not found.
                </AppText>
              )}
            </View>
          </Pressable>
        )}
      </View>

      {/* Bottom Thumbnail Strip & Metadata Footer */}
      {controlsVisible && memory ? (
        <View
          style={[
            styles.footer,
            {
              backgroundColor: darkColors.surfaceContainerLow,
              borderTopColor: darkColors.outlineVariant,
              paddingHorizontal: spacing.pageMargin,
              paddingTop: spacing.gutterMd,
              paddingBottom: Math.max(insets.bottom, spacing.gutterLg),
              gap: spacing.gutterMd,
            },
          ]}
        >
          {photos.length > 0 ? (
            <FlatList
              data={photos}
              horizontal
              keyExtractor={(item) => `strip-${item.id}`}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[
                styles.stripContent,
                { gap: spacing.gutterSm },
              ]}
              renderItem={({ item, index }) => {
                const isActive = index === currentIndex;
                return (
                  <Pressable
                    onPress={() => jumpToPhoto(index)}
                    accessibilityRole="button"
                    accessibilityLabel={`View photo ${index + 1}`}
                    style={[
                      styles.stripThumb,
                      {
                        borderRadius: radius.sm,
                        borderColor: isActive
                          ? darkColors.primary
                          : darkColors.outlineVariant,
                        borderWidth: isActive ? 2 : 1,
                        opacity: isActive ? 1 : 0.68,
                      },
                    ]}
                  >
                    <Image
                      source={{ uri: item.thumbnail_path || item.file_path }}
                      contentFit="cover"
                      style={styles.fullImage}
                    />
                  </Pressable>
                );
              }}
            />
          ) : null}

          <AppText
            variant="monoSm"
            color={darkColors.onSurfaceVariant}
            style={styles.centerText}
          >
            {[
              formatShortDate(memory.memory_date),
              memory.category,
              memory.latitude !== null && memory.longitude !== null
                ? formatCoordinates(memory.latitude, memory.longitude)
                : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </AppText>
        </View>
      ) : null}

      {/* Swipe-Up / Info Button Bottom Sheet */}
      <BottomSheet
        ref={infoSheetRef}
        index={-1}
        snapPoints={["50%", "84%"]}
        enablePanDownToClose
        onChange={(index) => setInfoSheetOpen(index >= 0)}
      >
        <BottomSheetScrollView
          contentContainerStyle={[
            styles.sheetContent,
            { paddingBottom: Math.max(insets.bottom, spacing.gutterLg) },
          ]}
        >
          {memory ? (
            <>
              <View style={styles.sheetHeader}>
                <Chip
                  label={memory.category}
                  iconColor={CATEGORY_COLORS[memory.category]}
                  selected
                  onPress={() => undefined}
                />
                <AppText variant="monoSm" color={colors.onSurfaceVariant}>
                  {formatLongDate(memory.memory_date)}
                </AppText>
              </View>

              <AppText variant="headlineMd">{memory.title}</AppText>

              <AppText variant="bodyMd" color={colors.onSurfaceVariant}>
                {memory.description || "No journal notes added."}
              </AppText>

              {memory.latitude !== null && memory.longitude !== null ? (
                <View style={{ gap: spacing.gutterSm }}>
                  <View style={styles.addressRow}>
                    <Ionicons
                      name="location-outline"
                      size={18}
                      color={colors.tertiary}
                    />
                    <AppText variant="monoSm" color={colors.tertiary}>
                      {resolvedAddress ||
                        formatCoordinates(memory.latitude, memory.longitude)}
                    </AppText>
                  </View>

                  <View
                    style={[
                      styles.miniMapContainer,
                      {
                        borderColor: colors.outlineVariant,
                        borderRadius: radius.default,
                      },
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

              <View style={[styles.sheetActions, { gap: spacing.gutterSm }]}>
                <Button
                  variant="primary"
                  title="Edit"
                  icon="create-outline"
                  onPress={() => {
                    infoSheetRef.current?.close();
                    navigation.navigate("EditMemory", { memoryId });
                  }}
                  style={styles.flexBtn}
                />
                <Button
                  variant="secondary"
                  title="Share"
                  icon="share-outline"
                  onPress={() => void handleShare()}
                  style={styles.flexBtn}
                />
              </View>

              <Button
                variant="destructive"
                title="Delete memory"
                icon="trash-outline"
                onPress={() => setShowDeleteDialog(true)}
              />
            </>
          ) : null}
        </BottomSheetScrollView>
      </BottomSheet>

      <Dialog
        visible={showDeleteDialog}
        title="Delete memory?"
        message="This will remove this memory and its photos from the journal."
        confirmLabel="Delete permanently"
        cancelLabel="Cancel"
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
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  topLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
  },
  topTitleWrap: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  darkCircleButton: {
    width: 48,
    height: 48,
    borderRadius: 9999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  stageWrap: {
    flex: 1,
    justifyContent: "center",
    position: "relative",
  },
  slideCenter: {
    justifyContent: "center",
    alignItems: "center",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  noPhotoCard: {
    width: "100%",
    padding: 24,
    alignItems: "center",
    gap: 10,
  },
  centerText: {
    textAlign: "center",
  },
  navArrow: {
    position: "absolute",
    width: 48,
    height: 48,
    borderRadius: 9999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.9,
  },
  navArrowLeft: {
    left: 12,
  },
  navArrowRight: {
    right: 12,
  },
  footer: {
    borderTopWidth: 1,
  },
  stripContent: {
    justifyContent: "center",
    alignItems: "center",
    flexGrow: 1,
  },
  stripThumb: {
    width: 56,
    height: 56,
    overflow: "hidden",
  },
  fullImage: {
    width: "100%",
    height: "100%",
  },
  sheetContent: {
    paddingHorizontal: 16,
    gap: 12,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  miniMapContainer: {
    height: 150,
    overflow: "hidden",
    borderWidth: 1,
  },
  sheetActions: {
    flexDirection: "row",
  },
  flexBtn: {
    flex: 1,
  },
});
