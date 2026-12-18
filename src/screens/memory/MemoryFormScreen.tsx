import React, { useEffect, useMemo, useReducer, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";

import AppText from "../../components/common/AppText";
import ScreenContainer from "../../components/common/ScreenContainer";
import {
  Button,
  Card,
  Chip,
  Dialog,
  TextField,
  TopAppBar,
} from "../../components/ui";
import { CATEGORIES, CATEGORY_COLORS } from "../../constants/categories";
import { useTheme } from "../../context/ThemeContext";
import {
  addMemoryPhoto,
  createMemory,
  deleteMemory,
  getMemoryById,
  getMemoryPhotos,
  removeMemoryPhoto,
  updateMemory,
} from "../../database/repositories/memoryRepository";
import type { Coordinate } from "../../navigation/navigationTypes";
import { triggerConfirmHaptic, triggerSelectionHaptic } from "../../services/haptics";
import {
  deletePermanentPhoto,
  savePhotoPermanently,
} from "../../services/photoStorage";
import type {
  CreateMemoryInput,
  Memory,
  MemoryCategory,
  MemoryPhoto,
  SyncStatus,
} from "../../types/memory";

const MAX_PHOTOS = 10;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type FormValues = {
  title: string;
  description: string;
  memory_date: string;
  category: MemoryCategory;
};

type FormErrors = Partial<Record<keyof FormValues, string>>;

type FormState = {
  values: FormValues;
  errors: FormErrors;
};

type FormAction =
  | {
      type: "SET_FIELD";
      field: "title" | "description" | "memory_date";
      value: string;
    }
  | {
      type: "SET_CATEGORY";
      value: MemoryCategory;
    }
  | {
      type: "SET_ERRORS";
      errors: FormErrors;
    }
  | {
      type: "RESET_FORM";
    }
  | {
      type: "LOAD_MEMORY";
      memory: Memory;
    };

type NewPhoto = {
  key: string;
  uri: string;
  fileName?: string | null;
};

type DisplayPhoto =
  | { kind: "existing"; id: number; uri: string }
  | { kind: "new"; key: string; uri: string };

function getTodayDate(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getCalendarDays(date: Date): (number | null)[] {
  const year = date.getFullYear();
  const month = date.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days: (number | null)[] = Array.from(
    { length: new Date(year, month, 1).getDay() },
    () => null,
  );

  for (let day = 1; day <= daysInMonth; day++) {
    days.push(day);
  }

  while (days.length < 42) {
    days.push(null);
  }

  return days;
}

function formatCalendarDate(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function formatDisplayDate(dateString: string): string {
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

const initialState: FormState = {
  values: {
    title: "",
    description: "",
    memory_date: getTodayDate(),
    category: "Other",
  },
  errors: {},
};

function formReducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case "SET_FIELD":
      return {
        ...state,
        values: {
          ...state.values,
          [action.field]: action.value,
        },
        errors: {
          ...state.errors,
          [action.field]: undefined,
        },
      };

    case "SET_CATEGORY":
      return {
        ...state,
        values: {
          ...state.values,
          category: action.value,
        },
        errors: {
          ...state.errors,
          category: undefined,
        },
      };

    case "SET_ERRORS":
      return {
        ...state,
        errors: action.errors,
      };

    case "RESET_FORM":
      return {
        values: {
          title: "",
          description: "",
          memory_date: getTodayDate(),
          category: "Other",
        },
        errors: {},
      };

    case "LOAD_MEMORY":
      return {
        values: {
          title: action.memory.title,
          description: action.memory.description,
          memory_date: action.memory.memory_date,
          category: action.memory.category,
        },
        errors: {},
      };

    default:
      return state;
  }
}

function validateDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function validateForm(values: FormValues): FormErrors {
  const errors: FormErrors = {};

  if (!values.title.trim()) {
    errors.title = "Please enter a memory title.";
  }

  if (!values.memory_date.trim()) {
    errors.memory_date = "Please enter a memory date.";
  } else if (!validateDate(values.memory_date)) {
    errors.memory_date = "Enter a valid date in YYYY-MM-DD format.";
  }

  return errors;
}

type MemoryFormScreenProps = {
  mode: "create" | "edit";
  memoryId?: string;
  onCancel: () => void;
  onSaved: () => void;
  onDeleted?: () => void;
  onChooseLocation: (
    initialCoordinate: Coordinate | null,
    onSelect: (coordinate: Coordinate) => void,
  ) => void;
};

export default function MemoryFormScreen({
  mode,
  memoryId,
  onCancel,
  onSaved,
  onDeleted,
  onChooseLocation,
}: MemoryFormScreenProps) {
  const { colors, isDark, radius, spacing, toggleTheme } = useTheme();

  const [state, dispatch] = useReducer(formReducer, initialState);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  const [showDateModal, setShowDateModal] = useState(false);
  const [showAddPhotoPrompt, setShowAddPhotoPrompt] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const [isLoading, setIsLoading] = useState(mode === "edit");
  const [isSaving, setIsSaving] = useState(false);
  const [isPickingPhoto, setIsPickingPhoto] = useState(false);
  const [loadedSyncStatus, setLoadedSyncStatus] = useState<SyncStatus>("pending");
  const [screenError, setScreenError] = useState("");

  const [existingPhotos, setExistingPhotos] = useState<MemoryPhoto[]>([]);
  const [removedPhotoIds, setRemovedPhotoIds] = useState<number[]>([]);
  const [newPhotos, setNewPhotos] = useState<NewPhoto[]>([]);

  // Retain the created ID if photo saving needs to be retried.
  const [createdMemoryId, setCreatedMemoryId] = useState<string | null>(null);
  const [savedPhotoUris, setSavedPhotoUris] = useState<string[]>([]);

  const [selectedCoordinate, setSelectedCoordinate] =
    useState<Coordinate | null>(null);

  const isEditMode = mode === "edit";

  const visibleExistingPhotos = existingPhotos.filter(
    (photo) => !removedPhotoIds.includes(photo.id),
  );

  const displayPhotos: DisplayPhoto[] = useMemo(
    () => [
      ...visibleExistingPhotos.map((p) => ({
        kind: "existing" as const,
        id: p.id,
        uri: p.file_path,
      })),
      ...newPhotos.map((p) => ({
        kind: "new" as const,
        key: p.key,
        uri: p.uri,
      })),
    ],
    [newPhotos, visibleExistingPhotos],
  );

  const totalPhotoCount = displayPhotos.length;

  useEffect(() => {
    if (!isEditMode) {
      setIsLoading(false);
      return;
    }

    if (!memoryId) {
      setScreenError("Memory ID is missing. Cannot load this memory.");
      setIsLoading(false);
      return;
    }

    const currentMemoryId = memoryId;
    let isActive = true;

    async function loadMemory() {
      try {
        setIsLoading(true);
        setScreenError("");

        const memory = await getMemoryById(currentMemoryId);
        if (!isActive) return;

        if (!memory) {
          setScreenError("Memory not found.");
          return;
        }

        const photos = await getMemoryPhotos(currentMemoryId);
        if (!isActive) return;

        dispatch({ type: "LOAD_MEMORY", memory });
        setLoadedSyncStatus(memory.sync_status);

        const [year, month] = memory.memory_date.split("-").map(Number);
        if (year && month) {
          setCalendarMonth(new Date(year, month - 1, 1));
        }

        setSelectedCoordinate(
          memory.latitude !== null && memory.longitude !== null
            ? {
                latitude: memory.latitude,
                longitude: memory.longitude,
              }
            : null,
        );

        setExistingPhotos(photos);
      } catch (error) {
        console.error("Error loading memory:", error);
        if (isActive) {
          setScreenError("Unable to load memory.");
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    void loadMemory();

    return () => {
      isActive = false;
    };
  }, [isEditMode, memoryId]);

  function handleFieldChange(
    field: "title" | "description" | "memory_date",
    value: string,
  ) {
    dispatch({
      type: "SET_FIELD",
      field,
      value,
    });
  }

  function changeCalendarMonth(amount: number) {
    setCalendarMonth(
      (current) =>
        new Date(current.getFullYear(), current.getMonth() + amount, 1),
    );
  }

  function handleSelectDate(day: number) {
    void triggerSelectionHaptic();
    handleFieldChange(
      "memory_date",
      formatCalendarDate(
        calendarMonth.getFullYear(),
        calendarMonth.getMonth(),
        day,
      ),
    );
    setShowDateModal(false);
  }

  function addPickedPhotos(assets: ImagePicker.ImagePickerAsset[]) {
    const remainingSlots = MAX_PHOTOS - totalPhotoCount;
    const selectedAssets = assets.slice(0, remainingSlots);

    const photosToAdd: NewPhoto[] = selectedAssets
      .filter((asset) => !newPhotos.some((photo) => photo.uri === asset.uri))
      .map((asset) => ({
        key: asset.assetId || asset.uri,
        uri: asset.uri,
        fileName: asset.fileName,
      }));

    setNewPhotos((current) => [...current, ...photosToAdd]);
  }

  async function handleChooseFromGallery() {
    setShowAddPhotoPrompt(false);
    if (totalPhotoCount >= MAX_PHOTOS) {
      Alert.alert(
        "Photo limit reached",
        `You can attach up to ${MAX_PHOTOS} photos to one memory.`,
      );
      return;
    }

    try {
      setIsPickingPhoto(true);
      const remainingSlots = MAX_PHOTOS - totalPhotoCount;

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: true,
        selectionLimit: remainingSlots,
        quality: 0.85,
      });

      if (!result.canceled) {
        addPickedPhotos(result.assets);
      }
    } catch {
      Alert.alert(
        "Gallery error",
        "Unable to open the photo gallery. Please try again.",
      );
    } finally {
      setIsPickingPhoto(false);
    }
  }

  async function handleTakePhoto() {
    setShowAddPhotoPrompt(false);
    if (totalPhotoCount >= MAX_PHOTOS) {
      Alert.alert(
        "Photo limit reached",
        `You can attach up to ${MAX_PHOTOS} photos to one memory.`,
      );
      return;
    }

    try {
      setIsPickingPhoto(true);
      const permission = await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Camera permission required",
          "Memory Map needs camera access only to take a photo for this memory.",
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.85,
      });

      if (!result.canceled) {
        addPickedPhotos(result.assets);
      }
    } catch {
      Alert.alert("Camera error", "Unable to take a photo. Please try again.");
    } finally {
      setIsPickingPhoto(false);
    }
  }

  function handleRemovePhoto(photo: DisplayPhoto) {
    void triggerSelectionHaptic();
    if (photo.kind === "existing") {
      setRemovedPhotoIds((current) =>
        current.includes(photo.id) ? current : [...current, photo.id],
      );
    } else {
      setNewPhotos((current) =>
        current.filter((item) => item.key !== photo.key),
      );
    }
  }

  function handleSelectLocation() {
    onChooseLocation(selectedCoordinate, (coordinate) => {
      setSelectedCoordinate(coordinate);
    });
  }

  async function handleSave() {
    const errors = validateForm(state.values);
    dispatch({ type: "SET_ERRORS", errors });

    if (Object.keys(errors).length > 0) {
      return;
    }

    try {
      setIsSaving(true);
      setScreenError("");

      const memoryData: CreateMemoryInput = {
        title: state.values.title.trim(),
        description: state.values.description.trim(),
        memory_date: state.values.memory_date,
        category: state.values.category,
        latitude: selectedCoordinate?.latitude ?? null,
        longitude: selectedCoordinate?.longitude ?? null,
        location_name: null,
      };

      let targetMemoryId = memoryId || createdMemoryId;

      if (targetMemoryId) {
        await updateMemory(targetMemoryId, memoryData);
      } else {
        const createdMemory = await createMemory(memoryData);
        targetMemoryId = createdMemory.id;
        setCreatedMemoryId(targetMemoryId);
      }

      for (let index = 0; index < newPhotos.length; index++) {
        const photo = newPhotos[index];
        if (savedPhotoUris.includes(photo.uri)) {
          continue;
        }

        const savedPhoto = await savePhotoPermanently(
          photo.uri,
          targetMemoryId,
          photo.fileName,
        );

        try {
          await addMemoryPhoto(
            targetMemoryId,
            savedPhoto.filePath,
            existingPhotos.length + index,
            savedPhoto.thumbnailPath,
          );
          setSavedPhotoUris((current) => [...current, photo.uri]);
        } catch (error) {
          deletePermanentPhoto(savedPhoto.filePath, savedPhoto.thumbnailPath);
          throw error;
        }
      }

      for (const photo of existingPhotos) {
        if (removedPhotoIds.includes(photo.id)) {
          await removeMemoryPhoto(photo.id);
          deletePermanentPhoto(photo.file_path, photo.thumbnail_path);
        }
      }

      void triggerConfirmHaptic();

      if (!isEditMode) {
        dispatch({ type: "RESET_FORM" });
        const today = new Date();
        setCalendarMonth(new Date(today.getFullYear(), today.getMonth(), 1));
        setSelectedCoordinate(null);
        setExistingPhotos([]);
        setRemovedPhotoIds([]);
        setNewPhotos([]);
        setCreatedMemoryId(null);
        setSavedPhotoUris([]);
      }

      onSaved();
    } catch (error) {
      console.error("Memory save error:", error);
      setScreenError(
        "The memory or some photos could not be saved. Please try again. Your saved memory details have been retained.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!memoryId) {
      return;
    }

    setShowDeleteDialog(false);
    try {
      setIsSaving(true);
      await deleteMemory(memoryId);
      void triggerConfirmHaptic();
      if (onDeleted) {
        onDeleted();
      } else {
        onSaved();
      }
    } catch {
      setScreenError("Unable to delete this memory right now.");
      setIsSaving(false);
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

  const calendarDays = getCalendarDays(calendarMonth);
  const monthLabel = calendarMonth.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  return (
    <ScreenContainer padded={false} edges={["top", "bottom"]}>
      {/* Contextual Top App Bar matching create_memory_editor & edit_memory */}
      <TopAppBar
        title={isEditMode ? "Edit memory" : "New memory"}
        subtitle={
          isEditMode
            ? loadedSyncStatus === "synced"
              ? "Synced"
              : "Saved locally"
            : "Offline draft"
        }
        onBack={onCancel}
        backAccessibilityLabel={
          isEditMode ? "Back to memory details" : "Back to timeline"
        }
        rightSlot={
          <View style={[styles.topRightRow, { gap: spacing.gutterXs }]}>
            {!isEditMode ? (
              <Button
                variant="icon"
                icon={isDark ? "sunny-outline" : "moon-outline"}
                accessibilityLabel={
                  isDark ? "Switch to light theme" : "Switch to dark theme"
                }
                onPress={toggleTheme}
              />
            ) : null}
            <Button
              variant="primary"
              title={
                isSaving
                  ? "Saving..."
                  : isEditMode
                    ? "Update"
                    : "Save"
              }
              disabled={isSaving || isPickingPhoto}
              onPress={() => void handleSave()}
            />
          </View>
        }
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={{
            paddingHorizontal: spacing.pageMargin,
            paddingVertical: spacing.gutterLg,
            gap: spacing.gutterLg,
            paddingBottom: spacing.section,
          }}
          keyboardShouldPersistTaps="handled"
        >
          {screenError ? (
            <Card
              variant="outlined"
              style={{
                backgroundColor: colors.errorContainer,
                borderColor: colors.error,
              }}
            >
              <AppText variant="bodyMd" color={colors.onErrorContainer}>
                {screenError}
              </AppText>
            </Card>
          ) : null}

          {/* Photos Section */}
          <View style={{ gap: spacing.gutterSm }}>
            <View style={styles.sectionHeaderRow}>
              <AppText
                variant="labelSm"
                color={colors.onSurfaceVariant}
                style={styles.uppercaseHeading}
              >
                Photos ({totalPhotoCount} attached)
              </AppText>
              <AppText variant="monoSm" color={colors.onSurfaceVariant}>
                {isEditMode
                  ? `Tap × to remove (${totalPhotoCount}/${MAX_PHOTOS})`
                  : `${totalPhotoCount}/${MAX_PHOTOS} · Local storage`}
              </AppText>
            </View>

            {isEditMode ? (
              <View style={[styles.editPhotoGrid, { gap: spacing.gutterSm }]}>
                {displayPhotos.map((photo) => (
                  <View
                    key={photo.kind === "existing" ? `ex-${photo.id}` : photo.key}
                    style={[
                      styles.editPhotoTile,
                      {
                        borderRadius: radius.sm,
                        borderColor: colors.outlineVariant,
                      },
                    ]}
                  >
                    <Image
                      source={{ uri: photo.uri }}
                      contentFit="cover"
                      style={styles.fullImage}
                    />
                    <Pressable
                      onPress={() => handleRemovePhoto(photo)}
                      accessibilityRole="button"
                      accessibilityLabel="Remove photo"
                      style={[
                        styles.removeBadge,
                        {
                          backgroundColor: colors.inverseSurface,
                          borderRadius: radius.full,
                        },
                      ]}
                    >
                      <Ionicons
                        name="close"
                        size={16}
                        color={colors.inverseOnSurface}
                      />
                    </Pressable>
                  </View>
                ))}

                {totalPhotoCount < MAX_PHOTOS ? (
                  <Pressable
                    onPress={() => setShowAddPhotoPrompt(true)}
                    disabled={isPickingPhoto || isSaving}
                    accessibilityRole="button"
                    accessibilityLabel="Add photo"
                    style={[
                      styles.editPhotoTile,
                      styles.dashedTile,
                      {
                        borderRadius: radius.sm,
                        borderColor: colors.outline,
                        backgroundColor: colors.surfaceContainerLow,
                      },
                    ]}
                  >
                    {isPickingPhoto ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <>
                        <Ionicons
                          name="camera-outline"
                          size={22}
                          color={colors.primary}
                        />
                        <AppText variant="labelSm">Add photo</AppText>
                      </>
                    )}
                  </Pressable>
                ) : null}
              </View>
            ) : (
              <>
                <View style={[styles.createPhotoRow, { gap: spacing.gutterSm }]}>
                  {/* 2/3 Featured Preview */}
                  <View
                    style={[
                      styles.createPrimaryPhoto,
                      {
                        borderRadius: radius.sm,
                        borderColor: displayPhotos[0]
                          ? colors.outlineVariant
                          : colors.outline,
                        backgroundColor: colors.surfaceContainerLow,
                        borderStyle: displayPhotos[0] ? "solid" : "dashed",
                      },
                    ]}
                  >
                    {displayPhotos[0] ? (
                      <>
                        <Image
                          source={{ uri: displayPhotos[0].uri }}
                          contentFit="cover"
                          style={styles.fullImage}
                        />
                        <Pressable
                          onPress={() => handleRemovePhoto(displayPhotos[0])}
                          accessibilityRole="button"
                          accessibilityLabel="Remove photo"
                          style={[
                            styles.removeBadgeLarge,
                            {
                              backgroundColor: colors.inverseSurface,
                              borderRadius: radius.full,
                            },
                          ]}
                        >
                          <Ionicons
                            name="close"
                            size={18}
                            color={colors.inverseOnSurface}
                          />
                        </Pressable>
                      </>
                    ) : (
                      <View style={styles.emptyPhotoHint}>
                        <Ionicons
                          name="image-outline"
                          size={28}
                          color={colors.onSurfaceVariant}
                        />
                        <AppText
                          variant="bodySm"
                          color={colors.onSurfaceVariant}
                        >
                          Add up to {MAX_PHOTOS} photos
                        </AppText>
                      </View>
                    )}
                  </View>

                  {/* 1/3 Stacked Camera & Gallery Tiles */}
                  <View
                    style={[styles.createPickerCol, { gap: spacing.gutterSm }]}
                  >
                    <Pressable
                      onPress={() => void handleTakePhoto()}
                      disabled={isPickingPhoto || isSaving}
                      accessibilityRole="button"
                      accessibilityLabel="Take photo with camera"
                      style={[
                        styles.stackedPickerTile,
                        {
                          borderRadius: radius.sm,
                          borderColor: colors.outline,
                          backgroundColor: colors.surfaceContainerLow,
                        },
                      ]}
                    >
                      <Ionicons
                        name="camera-outline"
                        size={20}
                        color={colors.primary}
                      />
                      <AppText variant="labelSm">Camera</AppText>
                    </Pressable>

                    <Pressable
                      onPress={() => void handleChooseFromGallery()}
                      disabled={isPickingPhoto || isSaving}
                      accessibilityRole="button"
                      accessibilityLabel="Choose photos from gallery"
                      style={[
                        styles.stackedPickerTile,
                        {
                          borderRadius: radius.sm,
                          borderColor: colors.outline,
                          backgroundColor: colors.surfaceContainerLow,
                        },
                      ]}
                    >
                      <Ionicons
                        name="images-outline"
                        size={20}
                        color={colors.secondary}
                      />
                      <AppText variant="labelSm">Gallery</AppText>
                    </Pressable>
                  </View>
                </View>

                {displayPhotos.length > 1 ? (
                  <View style={[styles.extraPhotosRow, { gap: spacing.gutterSm }]}>
                    {displayPhotos.slice(1).map((photo) => (
                      <View
                        key={
                          photo.kind === "existing"
                            ? `ex-${photo.id}`
                            : photo.key
                        }
                        style={[
                          styles.extraPhotoThumb,
                          {
                            borderRadius: radius.sm,
                            borderColor: colors.outlineVariant,
                          },
                        ]}
                      >
                        <Image
                          source={{ uri: photo.uri }}
                          contentFit="cover"
                          style={styles.fullImage}
                        />
                        <Pressable
                          onPress={() => handleRemovePhoto(photo)}
                          accessibilityRole="button"
                          accessibilityLabel="Remove photo"
                          style={[
                            styles.removeBadge,
                            {
                              backgroundColor: colors.inverseSurface,
                              borderRadius: radius.full,
                            },
                          ]}
                        >
                          <Ionicons
                            name="close"
                            size={14}
                            color={colors.inverseOnSurface}
                          />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                ) : null}
              </>
            )}
          </View>

          {/* Title Input */}
          <TextField
            label="Title"
            value={state.values.title}
            onChangeText={(value) => handleFieldChange("title", value)}
            placeholder="Give this moment a title"
            error={state.errors.title}
          />

          {/* Journal Notes Input */}
          <TextField
            label="Journal notes"
            value={state.values.description}
            onChangeText={(value) => handleFieldChange("description", value)}
            placeholder="Write what stood out..."
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            style={styles.notesInput}
          />

          {/* Structured Date & Location Card */}
          <Card variant="tinted" style={styles.metaGroupCard}>
            <Pressable
              onPress={() => {
                void triggerSelectionHaptic();
                setShowDateModal(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Choose memory date"
              style={[
                styles.metaRow,
                {
                  paddingHorizontal: spacing.gutterLg,
                  paddingVertical: spacing.gutterMd,
                  borderBottomColor: colors.outlineVariant,
                  borderBottomWidth: 1,
                },
              ]}
            >
              <View style={[styles.metaLeft, { gap: spacing.gutterMd }]}>
                <Ionicons
                  name="calendar-outline"
                  size={20}
                  color={colors.primary}
                />
                <View style={styles.metaTextWrap}>
                  <AppText variant="labelLg">
                    {formatDisplayDate(state.values.memory_date)}
                  </AppText>
                  <AppText
                    variant="monoSm"
                    color={
                      state.errors.memory_date
                        ? colors.error
                        : colors.onSurfaceVariant
                    }
                  >
                    {state.errors.memory_date || state.values.memory_date}
                  </AppText>
                </View>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={colors.onSurfaceVariant}
              />
            </Pressable>

            <View
              style={[
                styles.metaRow,
                {
                  paddingHorizontal: spacing.gutterLg,
                  paddingVertical: spacing.gutterMd,
                },
              ]}
            >
              <Pressable
                onPress={handleSelectLocation}
                accessibilityRole="button"
                accessibilityLabel="Select memory location"
                style={[styles.metaLeft, { gap: spacing.gutterMd }]}
              >
                <Ionicons
                  name="location-outline"
                  size={20}
                  color={colors.secondary}
                />
                <View style={styles.metaTextWrap}>
                  <AppText variant="labelLg">
                    {selectedCoordinate
                      ? "Pinned map location"
                      : "Add GPS or map location"}
                  </AppText>
                  <AppText variant="monoSm" color={colors.onSurfaceVariant}>
                    {selectedCoordinate
                      ? formatCoordinates(
                          selectedCoordinate.latitude,
                          selectedCoordinate.longitude,
                        )
                      : "Optional · Tap to choose on map"}
                  </AppText>
                </View>
              </Pressable>

              <View style={styles.locationTrailingActions}>
                {selectedCoordinate ? (
                  <Pressable
                    onPress={() => {
                      void triggerSelectionHaptic();
                      setSelectedCoordinate(null);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Remove pinned location"
                    hitSlop={8}
                    style={styles.iconHitTarget}
                  >
                    <Ionicons
                      name="close-circle-outline"
                      size={20}
                      color={colors.error}
                    />
                  </Pressable>
                ) : null}

                <Pressable
                  onPress={handleSelectLocation}
                  accessibilityRole="button"
                  accessibilityLabel="Open map location picker"
                  hitSlop={8}
                  style={styles.iconHitTarget}
                >
                  <Ionicons
                    name="create-outline"
                    size={20}
                    color={colors.onSurfaceVariant}
                  />
                </Pressable>
              </View>
            </View>
          </Card>

          {/* Category Selection Chips */}
          <View style={{ gap: spacing.gutterSm }}>
            <AppText
              variant="labelSm"
              color={colors.onSurfaceVariant}
              style={styles.uppercaseHeading}
            >
              Category
            </AppText>
            <View style={[styles.chipsWrap, { gap: spacing.gutterSm }]}>
              {CATEGORIES.map((category) => (
                <Chip
                  key={category}
                  label={category}
                  iconColor={CATEGORY_COLORS[category]}
                  selected={state.values.category === category}
                  onPress={() =>
                    dispatch({ type: "SET_CATEGORY", value: category })
                  }
                />
              ))}
            </View>
          </View>

          {/* Delete Memory in Edit Mode matching edit_memory/code.html */}
          {isEditMode && memoryId ? (
            <Button
              variant="destructive"
              title="Delete memory"
              icon="trash-outline"
              disabled={isSaving}
              onPress={() => setShowDeleteDialog(true)}
            />
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Date Picker Modal */}
      <Modal
        visible={showDateModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDateModal(false)}
      >
        <Pressable
          style={[styles.modalScrim, { backgroundColor: colors.scrim }]}
          onPress={() => setShowDateModal(false)}
        >
          <Pressable
            style={[
              styles.calendarModalCard,
              {
                backgroundColor: colors.surfaceContainerHigh,
                borderColor: colors.outlineVariant,
                borderRadius: radius.lg,
                padding: spacing.gutterLg,
                gap: spacing.gutterMd,
              },
            ]}
            onPress={() => undefined}
          >
            <View style={styles.calendarNavRow}>
              <Button
                variant="icon"
                icon="chevron-back"
                accessibilityLabel="Previous month"
                onPress={() => changeCalendarMonth(-1)}
              />
              <AppText variant="headlineMd">{monthLabel}</AppText>
              <Button
                variant="icon"
                icon="chevron-forward"
                accessibilityLabel="Next month"
                onPress={() => changeCalendarMonth(1)}
              />
            </View>

            <View style={styles.weekHeaderRow}>
              {WEEKDAYS.map((day) => (
                <AppText
                  key={day}
                  variant="labelSm"
                  color={colors.onSurfaceVariant}
                  style={styles.weekdayCell}
                >
                  {day}
                </AppText>
              ))}
            </View>

            <View style={styles.daysGrid}>
              {calendarDays.map((day, index) => {
                if (day === null) {
                  return <View key={`blank-${index}`} style={styles.dayCell} />;
                }

                const iso = formatCalendarDate(
                  calendarMonth.getFullYear(),
                  calendarMonth.getMonth(),
                  day,
                );
                const selected = iso === state.values.memory_date;

                return (
                  <Pressable
                    key={iso}
                    onPress={() => handleSelectDate(day)}
                    style={[
                      styles.dayCell,
                      {
                        borderRadius: radius.full,
                        backgroundColor: selected
                          ? colors.primary
                          : "transparent",
                      },
                    ]}
                  >
                    <AppText
                      variant="labelLg"
                      color={selected ? colors.onPrimary : colors.onSurface}
                    >
                      {day}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>

            <TextField
              label="Or enter ISO date (YYYY-MM-DD)"
              mono
              value={state.values.memory_date}
              onChangeText={(value) => handleFieldChange("memory_date", value)}
              placeholder="2026-12-18"
              error={state.errors.memory_date}
            />

            <Button
              variant="secondary"
              title="Done"
              onPress={() => setShowDateModal(false)}
            />
          </Pressable>
        </Pressable>
      </Modal>

      {/* Edit Mode Camera vs Gallery Choice Modal */}
      <Modal
        visible={showAddPhotoPrompt}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAddPhotoPrompt(false)}
      >
        <Pressable
          style={[styles.modalScrim, { backgroundColor: colors.scrim }]}
          onPress={() => setShowAddPhotoPrompt(false)}
        >
          <Pressable
            style={[
              styles.calendarModalCard,
              {
                backgroundColor: colors.surfaceContainerHigh,
                borderColor: colors.outlineVariant,
                borderRadius: radius.lg,
                padding: spacing.gutterXl,
                gap: spacing.gutterMd,
              },
            ]}
            onPress={() => undefined}
          >
            <AppText variant="headlineMd">Add photo</AppText>
            <Button
              variant="primary"
              title="Take photo with camera"
              icon="camera-outline"
              onPress={() => void handleTakePhoto()}
            />
            <Button
              variant="secondary"
              title="Choose from gallery"
              icon="images-outline"
              onPress={() => void handleChooseFromGallery()}
            />
            <Button
              variant="text"
              title="Cancel"
              onPress={() => setShowAddPhotoPrompt(false)}
            />
          </Pressable>
        </Pressable>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <Dialog
        visible={showDeleteDialog}
        title="Delete memory?"
        message="This will remove the memory and its local photo links from this journal and queue deletion on your next sync."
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
  flex: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  topRightRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  uppercaseHeading: {
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  createPhotoRow: {
    flexDirection: "row",
    height: 152,
  },
  createPrimaryPhoto: {
    flex: 2,
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
  },
  emptyPhotoHint: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 8,
  },
  createPickerCol: {
    flex: 1,
  },
  stackedPickerTile: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  extraPhotosRow: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  extraPhotoThumb: {
    width: 72,
    height: 72,
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
  },
  editPhotoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  editPhotoTile: {
    width: "31%",
    height: 112,
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
  },
  dashedTile: {
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  fullImage: {
    width: "100%",
    height: "100%",
  },
  removeBadgeLarge: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.92,
  },
  removeBadge: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.92,
  },
  notesInput: {
    minHeight: 108,
    paddingTop: 10,
  },
  metaGroupCard: {
    padding: 0,
    overflow: "hidden",
  },
  metaRow: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  metaLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
  },
  metaTextWrap: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  locationTrailingActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  iconHitTarget: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  modalScrim: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  calendarModalCard: {
    borderWidth: 1,
  },
  calendarNavRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  weekHeaderRow: {
    flexDirection: "row",
  },
  weekdayCell: {
    flex: 1,
    textAlign: "center",
  },
  daysGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  dayCell: {
    width: "14.28%",
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
});
