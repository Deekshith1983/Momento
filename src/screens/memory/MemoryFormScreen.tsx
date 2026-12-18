import React, { useEffect, useReducer, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";

import * as ImagePicker from "expo-image-picker";

import AppButton from "../../components/common/AppButton";
import AppText from "../../components/common/AppText";
import ScreenContainer from "../../components/common/ScreenContainer";

import { useTheme } from "../../context/ThemeContext";

import {
  addMemoryPhoto,
  createMemory,
  getMemoryById,
  getMemoryPhotos,
  removeMemoryPhoto,
  updateMemory,
} from "../../database/repositories/memoryRepository";

import {
  deletePermanentPhoto,
  savePhotoPermanently,
} from "../../services/photoStorage";

import type {
  CreateMemoryInput,
  Memory,
  MemoryCategory,
  MemoryPhoto,
} from "../../types/memory";

import type { Coordinate } from "../../navigation/navigationTypes";

const CATEGORIES: MemoryCategory[] = [
  "Travel",
  "Family",
  "Milestone",
  "Food",
  "Other",
];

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
  onChooseLocation,
}: MemoryFormScreenProps) {
  const { theme } = useTheme();

  const [state, dispatch] = useReducer(formReducer, initialState);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const [isLoading, setIsLoading] = useState(mode === "edit");
  const [isSaving, setIsSaving] = useState(false);
  const [isPickingPhoto, setIsPickingPhoto] = useState(false);

  const [screenError, setScreenError] = useState("");

  const [existingPhotos, setExistingPhotos] = useState<MemoryPhoto[]>([]);
  const [removedPhotoIds, setRemovedPhotoIds] = useState<number[]>([]);
  const [newPhotos, setNewPhotos] = useState<NewPhoto[]>([]);

  // Retain the created ID if photo saving needs to be retried.
  const [createdMemoryId, setCreatedMemoryId] = useState<string | null>(null);

  // Prevent successfully saved photos from being inserted twice on retry.
  const [savedPhotoUris, setSavedPhotoUris] = useState<string[]>([]);

  const [selectedCoordinate, setSelectedCoordinate] =
    useState<Coordinate | null>(null);

  const isEditMode = mode === "edit";

  const visibleExistingPhotos = existingPhotos.filter(
    (photo) => !removedPhotoIds.includes(photo.id),
  );

  const totalPhotoCount = visibleExistingPhotos.length + newPhotos.length;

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

    // Store the validated ID in a constant for use inside the async function.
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

        dispatch({
          type: "LOAD_MEMORY",
          memory,
        });
        const [year, month] = memory.memory_date.split("-").map(Number);
        setCalendarMonth(new Date(year, month - 1, 1));
        setSelectedCoordinate(
          memory.latitude !== null && memory.longitude !== null
            ? {
                latitude: memory.latitude,
                longitude: memory.longitude,
              }
            : null,
        );

        setExistingPhotos(photos);

        // Keep the remaining existing photo-loading logic here.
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

    loadMemory();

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
    handleFieldChange(
      "memory_date",
      formatCalendarDate(
        calendarMonth.getFullYear(),
        calendarMonth.getMonth(),
        day,
      ),
    );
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

      // The Android system photo picker handles access to selected photos.
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: true,
        selectionLimit: remainingSlots,
        quality: 0.85,
      });

      if (!result.canceled) {
        addPickedPhotos(result.assets);
      }
    } catch (error) {
      Alert.alert(
        "Gallery error",
        "Unable to open the photo gallery. Please try again.",
      );
    } finally {
      setIsPickingPhoto(false);
    }
  }

  async function handleTakePhoto() {
    if (totalPhotoCount >= MAX_PHOTOS) {
      Alert.alert(
        "Photo limit reached",
        `You can attach up to ${MAX_PHOTOS} photos to one memory.`,
      );
      return;
    }

    try {
      setIsPickingPhoto(true);

      // Ask for camera permission only when the user chooses this action.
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
    } catch (error) {
      Alert.alert("Camera error", "Unable to take a photo. Please try again.");
    } finally {
      setIsPickingPhoto(false);
    }
  }

  function handleRemoveNewPhoto(photoKey: string) {
    setNewPhotos((current) =>
      current.filter((photo) => photo.key !== photoKey),
    );
  }

  function handleRemoveExistingPhoto(photoId: number) {
    setRemovedPhotoIds((current) =>
      current.includes(photoId) ? current : [...current, photoId],
    );
  }

  function handleSelectLocation() {
    onChooseLocation(selectedCoordinate, (coordinate) => {
      setSelectedCoordinate(coordinate);
    });
  }

  async function handleSave() {
    const errors = validateForm(state.values);

    dispatch({
      type: "SET_ERRORS",
      errors,
    });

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

      // Copy new images into permanent storage and save their paths in SQLite.
      for (let index = 0; index < newPhotos.length; index++) {
        const photo = newPhotos[index];

        if (savedPhotoUris.includes(photo.uri)) {
          continue;
        }

        const permanentPath = await savePhotoPermanently(
          photo.uri,
          targetMemoryId,
          photo.fileName,
        );

        try {
          await addMemoryPhoto(
            targetMemoryId,
            permanentPath,
            existingPhotos.length + index,
          );

          setSavedPhotoUris((current) => [...current, photo.uri]);
        } catch (error) {
          // Avoid leaving an unreferenced copied file behind.
          deletePermanentPhoto(permanentPath);
          throw error;
        }
      }

      // Remove existing photo records and their corresponding files.
      for (const photo of existingPhotos) {
        if (removedPhotoIds.includes(photo.id)) {
          await removeMemoryPhoto(photo.id);
          deletePermanentPhoto(photo.file_path);
        }
      }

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

  if (isLoading) {
    return (
      <ScreenContainer style={styles.centered}>
        <ActivityIndicator size="large" color={theme.primary} />
        <AppText color={theme.muted}>Loading memory...</AppText>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <AppText variant="title">
            {isEditMode ? "Edit Memory" : "Create Memory"}
          </AppText>

          <AppText color={theme.muted}>
            {isEditMode
              ? "Update the details of your memory."
              : "Capture a moment worth remembering."}
          </AppText>

          {screenError ? (
            <View
              style={[
                styles.errorContainer,
                { backgroundColor: theme.surface },
              ]}
            >
              <AppText color={theme.danger}>{screenError}</AppText>
            </View>
          ) : null}

          <View style={styles.fieldContainer}>
            <AppText variant="subtitle">Memory Title *</AppText>

            <TextInput
              value={state.values.title}
              onChangeText={(value) => handleFieldChange("title", value)}
              placeholder="e.g. My first trip to Goa"
              placeholderTextColor={theme.muted}
              style={[
                styles.input,
                {
                  backgroundColor: theme.card,
                  color: theme.text,
                  borderColor: state.errors.title ? theme.danger : theme.border,
                },
              ]}
              maxLength={100}
              returnKeyType="next"
            />

            {state.errors.title ? (
              <AppText color={theme.danger} variant="caption">
                {state.errors.title}
              </AppText>
            ) : null}
          </View>

          <View style={styles.fieldContainer}>
            <AppText variant="subtitle">Description</AppText>

            <TextInput
              value={state.values.description}
              onChangeText={(value) => handleFieldChange("description", value)}
              placeholder="Write about this memory..."
              placeholderTextColor={theme.muted}
              multiline
              textAlignVertical="top"
              style={[
                styles.input,
                styles.descriptionInput,
                {
                  backgroundColor: theme.card,
                  color: theme.text,
                  borderColor: theme.border,
                },
              ]}
              maxLength={2000}
            />

            <AppText color={theme.muted} variant="caption">
              {state.values.description.length}/2000 characters
            </AppText>
          </View>

          <View style={styles.fieldContainer}>
            <AppText variant="subtitle">Memory Date *</AppText>

            <View
              style={[
                styles.calendarContainer,
                {
                  backgroundColor: theme.card,
                  borderColor: state.errors.memory_date
                    ? theme.danger
                    : theme.border,
                },
              ]}
            >
              <View style={styles.calendarHeader}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Previous month"
                  onPress={() => changeCalendarMonth(-1)}
                  style={styles.calendarNavigationButton}
                >
                  <AppText color={theme.text} variant="subtitle">
                    ‹
                  </AppText>
                </Pressable>

                <AppText variant="subtitle">
                  {calendarMonth.toLocaleDateString(undefined, {
                    month: "long",
                    year: "numeric",
                  })}
                </AppText>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Next month"
                  onPress={() => changeCalendarMonth(1)}
                  style={styles.calendarNavigationButton}
                >
                  <AppText color={theme.text} variant="subtitle">
                    ›
                  </AppText>
                </Pressable>
              </View>

              <View style={styles.calendarGrid}>
                {WEEKDAYS.map((weekday) => (
                  <View key={weekday} style={styles.calendarCell}>
                    <AppText color={theme.muted} variant="caption">
                      {weekday}
                    </AppText>
                  </View>
                ))}

                {getCalendarDays(calendarMonth).map((day, index) => {
                  if (day === null) {
                    return (
                      <View
                        key={`empty-${index}`}
                        style={styles.calendarCell}
                      />
                    );
                  }

                  const dateValue = formatCalendarDate(
                    calendarMonth.getFullYear(),
                    calendarMonth.getMonth(),
                    day,
                  );
                  const isSelected = state.values.memory_date === dateValue;

                  return (
                    <Pressable
                      key={dateValue}
                      accessibilityRole="button"
                      accessibilityLabel={dateValue}
                      accessibilityState={{ selected: isSelected }}
                      onPress={() => handleSelectDate(day)}
                      style={[
                        styles.calendarCell,
                        styles.calendarDay,
                        isSelected && { backgroundColor: theme.primary },
                      ]}
                    >
                      <AppText
                        color={isSelected ? "#FFFFFF" : theme.text}
                        variant="caption"
                      >
                        {day}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {state.errors.memory_date ? (
              <AppText color={theme.danger} variant="caption">
                {state.errors.memory_date}
              </AppText>
            ) : (
              <AppText color={theme.muted} variant="caption">
                Selected: {state.values.memory_date}
              </AppText>
            )}
          </View>

          <View style={styles.fieldContainer}>
            <AppText variant="subtitle">Category *</AppText>

            <View style={styles.categoryContainer}>
              {CATEGORIES.map((category) => {
                const isSelected = state.values.category === category;

                return (
                  <Pressable
                    key={category}
                    onPress={() =>
                      dispatch({
                        type: "SET_CATEGORY",
                        value: category,
                      })
                    }
                    style={[
                      styles.categoryChip,
                      {
                        backgroundColor: isSelected
                          ? theme.primary
                          : theme.card,
                        borderColor: isSelected ? theme.primary : theme.border,
                      },
                    ]}
                  >
                    <AppText color={isSelected ? "#FFFFFF" : theme.text}>
                      {category}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.fieldContainer}>
            <AppText variant="subtitle">Memory Location</AppText>

            {selectedCoordinate ? (
              <>
                <AppText color={theme.muted} variant="caption">
                  Latitude: {selectedCoordinate.latitude.toFixed(6)}
                </AppText>

                <AppText color={theme.muted} variant="caption">
                  Longitude: {selectedCoordinate.longitude.toFixed(6)}
                </AppText>

                <AppButton
                  title="Change Location"
                  onPress={handleSelectLocation}
                  variant="outline"
                  disabled={isSaving}
                />

                <AppButton
                  title="Remove Location"
                  onPress={() => setSelectedCoordinate(null)}
                  variant="outline"
                  disabled={isSaving}
                />
              </>
            ) : (
              <>
                <AppText color={theme.muted} variant="caption">
                  No location selected for this memory.
                </AppText>

                <AppButton
                  title="Select Location"
                  onPress={handleSelectLocation}
                  variant="outline"
                  disabled={isSaving}
                />
              </>
            )}
          </View>

          <View style={styles.fieldContainer}>
            <AppText variant="subtitle">Memory Photos</AppText>

            <AppText color={theme.muted} variant="caption">
              Add up to {MAX_PHOTOS} photos to this memory.
              {` ${totalPhotoCount}/${MAX_PHOTOS} selected.`}
            </AppText>

            <View style={styles.photoActions}>
              <View style={styles.photoActionButton}>
                <AppButton
                  title="Take Photo"
                  onPress={handleTakePhoto}
                  variant="outline"
                  disabled={isPickingPhoto || isSaving}
                />
              </View>

              <View style={styles.photoActionButton}>
                <AppButton
                  title="Choose from Gallery"
                  onPress={handleChooseFromGallery}
                  variant="outline"
                  disabled={isPickingPhoto || isSaving}
                />
              </View>
            </View>

            {isPickingPhoto ? (
              <ActivityIndicator color={theme.primary} />
            ) : null}

            {totalPhotoCount > 0 ? (
              <View style={styles.photoGrid}>
                {visibleExistingPhotos.map((photo) => (
                  <View key={`existing-${photo.id}`} style={styles.photoItem}>
                    <Image
                      source={{ uri: photo.file_path }}
                      style={styles.photoPreview}
                    />

                    <Pressable
                      onPress={() => handleRemoveExistingPhoto(photo.id)}
                      style={styles.removePhotoButton}
                    >
                      <AppText color="#FFFFFF">×</AppText>
                    </Pressable>
                  </View>
                ))}

                {newPhotos.map((photo) => (
                  <View key={photo.key} style={styles.photoItem}>
                    <Image
                      source={{ uri: photo.uri }}
                      style={styles.photoPreview}
                    />

                    <Pressable
                      onPress={() => handleRemoveNewPhoto(photo.key)}
                      style={styles.removePhotoButton}
                    >
                      <AppText color="#FFFFFF">×</AppText>
                    </Pressable>
                  </View>
                ))}
              </View>
            ) : (
              <AppText color={theme.muted} variant="caption">
                No photos added yet.
              </AppText>
            )}
          </View>

          <View style={styles.buttonContainer}>
            <AppButton
              title={
                isSaving
                  ? "Saving..."
                  : isEditMode
                    ? "Update Memory"
                    : "Save Memory"
              }
              onPress={handleSave}
              disabled={isSaving || isPickingPhoto}
            />

            <AppButton
              title="Cancel"
              variant="outline"
              onPress={onCancel}
              disabled={isSaving}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  keyboardContainer: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
    gap: 20,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  fieldContainer: {
    gap: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  descriptionInput: {
    minHeight: 120,
  },
  calendarContainer: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 8,
  },
  calendarHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 4,
    marginBottom: 8,
  },
  calendarNavigationButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  calendarCell: {
    width: "14.2857%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  calendarDay: {
    borderRadius: 24,
  },
  categoryContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  categoryChip: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  photoActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  photoActionButton: {
    flexGrow: 1,
    flexBasis: "45%",
  },
  photoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  photoItem: {
    width: 100,
    height: 100,
    position: "relative",
  },
  photoPreview: {
    width: "100%",
    height: "100%",
    borderRadius: 10,
  },
  removePhotoButton: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#D32F2F",
    alignItems: "center",
    justifyContent: "center",
  },
  buttonContainer: {
    gap: 12,
    marginTop: 8,
  },
  errorContainer: {
    borderRadius: 8,
    padding: 12,
  },
});
