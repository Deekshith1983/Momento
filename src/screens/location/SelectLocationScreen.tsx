import React, { useEffect, useRef, useState } from "react";

import { ActivityIndicator, Alert, StyleSheet, View } from "react-native";

import * as Location from "expo-location";
import { Ionicons } from "@expo/vector-icons";
import MapView, { Marker, type Region } from "react-native-maps";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import AppText from "../../components/common/AppText";
import ScreenContainer from "../../components/common/ScreenContainer";
import { Button, Chip, TextField, TopAppBar } from "../../components/ui";
import { DARK_MAP_STYLE, LIGHT_MAP_STYLE } from "../../constants/mapStyles";
import { useTheme } from "../../context/ThemeContext";
import type {
  Coordinate,
  RootStackParamList,
} from "../../navigation/navigationTypes";
import { triggerConfirmHaptic, triggerImpactHaptic } from "../../services/haptics";
import { getCurrentDeviceLocation } from "../../services/locationService";

type Props = NativeStackScreenProps<RootStackParamList, "SelectLocation">;

const DEFAULT_COORDINATE: Coordinate = {
  latitude: 20.5937,
  longitude: 78.9629,
};

function formatCoordinates(lat: number, lng: number): string {
  const latDir = lat >= 0 ? "N" : "S";
  const lngDir = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}

export default function SelectLocationScreen({ navigation, route }: Props) {
  const { colors, isDark, mode, radius, shadows, spacing } = useTheme();

  const routeLatitude = route.params?.initialLatitude;
  const routeLongitude = route.params?.initialLongitude;

  const hasInitialCoordinate =
    routeLatitude !== undefined && routeLongitude !== undefined;
  const initialCoordinate: Coordinate | null = hasInitialCoordinate
    ? {
        latitude: routeLatitude,
        longitude: routeLongitude,
      }
    : null;

  const [selectedCoordinate, setSelectedCoordinate] =
    useState<Coordinate | null>(initialCoordinate);
  const [region, setRegion] = useState<Region | null>(
    initialCoordinate
      ? {
          ...initialCoordinate,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }
      : null,
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [placeLabel, setPlaceLabel] = useState(
    hasInitialCoordinate ? "Pinned location" : "Finding location...",
  );

  const mapRef = useRef<MapView | null>(null);
  const [isGettingLocation, setIsGettingLocation] =
    useState(!hasInitialCoordinate);
  const [accuracy, setAccuracy] = useState<number | null>(null);

  useEffect(() => {
    if (hasInitialCoordinate) {
      return;
    }

    let isActive = true;

    async function setInitialLocation() {
      try {
        const location = await getCurrentDeviceLocation();
        if (!isActive) return;

        const coordinate: Coordinate = {
          latitude: location.latitude,
          longitude: location.longitude,
        };

        setSelectedCoordinate(coordinate);
        setRegion({
          ...coordinate,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        });
        setAccuracy(location.accuracy);
        setPlaceLabel("Current GPS position");
      } catch (error) {
        if (!isActive) return;

        const message =
          error instanceof Error
            ? error.message
            : "Unable to get your current location.";

        Alert.alert("Location unavailable", message);
        setPlaceLabel("Tap map to choose");
        setRegion({
          ...DEFAULT_COORDINATE,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        });
      } finally {
        if (isActive) {
          setIsGettingLocation(false);
        }
      }
    }

    void setInitialLocation();

    return () => {
      isActive = false;
    };
  }, [hasInitialCoordinate]);

  const moveMapToLocation = (coordinate: Coordinate) => {
    const nextRegion: Region = {
      ...coordinate,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    };

    setRegion(nextRegion);
    mapRef.current?.animateToRegion(nextRegion, 450);
  };

  const handleUseCurrentLocation = async () => {
    try {
      void triggerImpactHaptic("light");
      setIsGettingLocation(true);

      const location = await getCurrentDeviceLocation();
      const coordinate: Coordinate = {
        latitude: location.latitude,
        longitude: location.longitude,
      };

      setSelectedCoordinate(coordinate);
      moveMapToLocation(coordinate);
      setAccuracy(location.accuracy);
      setPlaceLabel("Current GPS position");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to get your current location.";

      Alert.alert("Location unavailable", message);
    } finally {
      setIsGettingLocation(false);
    }
  };

  const handleSearchPlace = async () => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      return;
    }

    // Support direct "lat, lng" coordinate paste first.
    const coordMatch = trimmed.match(
      /^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/,
    );
    if (coordMatch) {
      const lat = Number(coordMatch[1]);
      const lng = Number(coordMatch[2]);
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        const coord = { latitude: lat, longitude: lng };
        setSelectedCoordinate(coord);
        moveMapToLocation(coord);
        setAccuracy(null);
        setPlaceLabel(trimmed);
        return;
      }
    }

    try {
      const results = await Location.geocodeAsync(trimmed);
      if (results.length > 0) {
        const first = results[0];
        const coord = {
          latitude: first.latitude,
          longitude: first.longitude,
        };
        setSelectedCoordinate(coord);
        moveMapToLocation(coord);
        setAccuracy(null);
        setPlaceLabel(trimmed);
      } else {
        Alert.alert(
          "Place not found",
          "Try a city name or paste coordinates like 45.8845, -123.9682.",
        );
      }
    } catch {
      Alert.alert(
        "Search unavailable",
        "Place geocoding is unavailable offline. Tap the map or drag the pin directly.",
      );
    }
  };

  const handleConfirmLocation = () => {
    if (!selectedCoordinate) {
      return;
    }

    void triggerConfirmHaptic();
    route.params?.onSelect(selectedCoordinate);
    navigation.goBack();
  };

  return (
    <ScreenContainer padded={false} edges={["top", "bottom"]}>
      <TopAppBar
        title="Select location"
        onBack={() => navigation.goBack()}
        backAccessibilityLabel="Back to editor"
        rightSlot={
          <Button
            variant="primary"
            title="Confirm"
            disabled={!selectedCoordinate}
            onPress={handleConfirmLocation}
          />
        }
      />

      {/* Interactive Map Picker Viewport */}
      <View
        style={[
          styles.mapViewport,
          { backgroundColor: colors.surfaceContainerHigh },
        ]}
      >
        {region ? (
          <MapView
            ref={mapRef}
            style={StyleSheet.absoluteFill}
            initialRegion={region}
            customMapStyle={mode === "dark" ? DARK_MAP_STYLE : LIGHT_MAP_STYLE}
            onPress={(event) => {
              const coord = event.nativeEvent.coordinate;
              setSelectedCoordinate(coord);
              setAccuracy(null);
              setPlaceLabel("Custom map pin");
            }}
          >
            {selectedCoordinate ? (
              <Marker
                coordinate={selectedCoordinate}
                draggable
                pinColor={colors.primary}
                title="Memory Location"
                description="Drag marker or tap map to adjust"
                onDragEnd={(event) => {
                  setSelectedCoordinate(event.nativeEvent.coordinate);
                  setAccuracy(null);
                  setPlaceLabel("Custom map pin");
                }}
              />
            ) : null}
          </MapView>
        ) : (
          <View style={styles.mapLoadingCenter}>
            <ActivityIndicator size="large" color={colors.primary} />
            <AppText variant="bodyMd" color={colors.onSurfaceVariant}>
              Loading map...
            </AppText>
          </View>
        )}

        {/* Floating Search Bar */}
        <View
          pointerEvents="box-none"
          style={[
            styles.floatingSearchWrap,
            {
              paddingHorizontal: spacing.pageMargin,
              paddingTop: spacing.gutterMd,
            },
          ]}
        >
          <TextField
            variant="search"
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search place or coordinates..."
            returnKeyType="search"
            onSubmitEditing={() => void handleSearchPlace()}
            trailingIcon={searchQuery ? "search" : undefined}
            trailingIconLabel="Search place"
            onPressTrailingIcon={() => void handleSearchPlace()}
            containerStyle={shadows.md}
          />

          <View
            style={[
              styles.hintPill,
              shadows.md,
              {
                backgroundColor: colors.inverseSurface,
                borderRadius: radius.full,
                paddingHorizontal: spacing.gutterSm,
                paddingVertical: spacing.gutterXs,
              },
            ]}
          >
            <AppText variant="monoSm" color={colors.inverseOnSurface}>
              Tap map or drag marker to adjust
            </AppText>
          </View>
        </View>

        {/* Use Current GPS Button */}
        <Button
          variant="icon"
          icon="locate"
          accessibilityLabel="Use current GPS location"
          onPress={() => void handleUseCurrentLocation()}
          style={[
            styles.gpsFloatingBtn,
            shadows.md,
            {
              right: spacing.pageMargin,
              bottom: spacing.gutterLg,
            },
          ]}
        />
      </View>

      {/* Bottom Coordinates Sheet matching select_location/code.html */}
      <View
        style={[
          styles.coordsSheet,
          {
            backgroundColor: isDark
              ? colors.surfaceContainerLow
              : colors.surfaceContainerLowest,
            borderTopColor: colors.outlineVariant,
            paddingHorizontal: spacing.pageMargin,
            paddingVertical: spacing.gutterLg,
            gap: spacing.gutterSm,
          },
        ]}
      >
        <View style={[styles.coordsTopRow, { gap: spacing.gutterSm }]}>
          <View style={styles.coordsTextWrap}>
            <AppText variant="titleMd" numberOfLines={1}>
              {placeLabel}
            </AppText>
            <AppText variant="monoSm" color={colors.tertiary} numberOfLines={1}>
              {selectedCoordinate
                ? formatCoordinates(
                    selectedCoordinate.latitude,
                    selectedCoordinate.longitude,
                  )
                : "No coordinates selected yet"}
            </AppText>
          </View>

          <Chip
            label={
              isGettingLocation
                ? "Locating..."
                : selectedCoordinate
                  ? "GPS ready"
                  : "Unpinned"
            }
            selected={Boolean(selectedCoordinate)}
            icon={
              isGettingLocation
                ? "sync-outline"
                : selectedCoordinate
                  ? "checkmark-circle-outline"
                  : "location-outline"
            }
            onPress={() => void handleUseCurrentLocation()}
          />
        </View>

        <View style={styles.accuracyRow}>
          <Ionicons
            name="radio-outline"
            size={14}
            color={colors.onSurfaceVariant}
          />
          <AppText variant="bodySm" color={colors.onSurfaceVariant}>
            {accuracy !== null
              ? `Device GPS lock · Accuracy ±${Math.round(accuracy)} m`
              : "Coordinates are saved locally in SQLite without network."}
          </AppText>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  mapViewport: {
    flex: 1,
    position: "relative",
    overflow: "hidden",
  },
  mapLoadingCenter: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  floatingSearchWrap: {
    position: "relative",
    zIndex: 10,
    gap: 8,
    alignItems: "stretch",
  },
  hintPill: {
    alignSelf: "center",
  },
  gpsFloatingBtn: {
    position: "absolute",
    zIndex: 10,
  },
  coordsSheet: {
    borderTopWidth: 1,
  },
  coordsTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  coordsTextWrap: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  accuracyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
});
