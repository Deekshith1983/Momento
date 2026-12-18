import React, { useEffect, useRef, useState } from "react";

import { ActivityIndicator, Alert, StyleSheet, View } from "react-native";

import MapView, { Marker, Region } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import AppButton from "../../components/common/AppButton";
import AppText from "../../components/common/AppText";
import { useTheme } from "../../context/ThemeContext";
import type {
  Coordinate,
  RootStackParamList,
} from "../../navigation/navigationTypes";

import { getCurrentDeviceLocation } from "../../services/locationService";

type Props = NativeStackScreenProps<RootStackParamList, "SelectLocation">;

const DEFAULT_COORDINATE: Coordinate = {
  latitude: 20.5937,
  longitude: 78.9629,
};

export default function SelectLocationScreen({ navigation, route }: Props) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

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
      } catch (error) {
        if (!isActive) return;

        const message =
          error instanceof Error
            ? error.message
            : "Unable to get your current location.";

        Alert.alert("Location unavailable", message);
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

  const updateSelectedLocation = (coordinate: Coordinate) => {
    setSelectedCoordinate(coordinate);
  };

  const moveMapToLocation = (coordinate: Coordinate) => {
    const nextRegion = {
      ...coordinate,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    };

    setRegion(nextRegion);
    mapRef.current?.animateToRegion(nextRegion);
  };

  const handleUseCurrentLocation = async () => {
    try {
      setIsGettingLocation(true);

      const location = await getCurrentDeviceLocation();

      const coordinate: Coordinate = {
        latitude: location.latitude,
        longitude: location.longitude,
      };

      updateSelectedLocation(coordinate);
      moveMapToLocation(coordinate);

      setAccuracy(location.accuracy);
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

  const handleConfirmLocation = () => {
    if (!selectedCoordinate) {
      return;
    }

    route.params?.onSelect(selectedCoordinate);
    navigation.goBack();
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View
        style={[
          styles.header,
          {
            backgroundColor: theme.surfaceContainer,
            borderBottomColor: theme.outlineVariant,
          },
        ]}
      >
        <AppText variant="titleLarge">Choose Memory Location</AppText>

        <AppText variant="bodyMedium" color={theme.onSurfaceVariant}>
          Tap the map or drag the marker to select a location.
        </AppText>
      </View>

      {region ? (
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={region}
          onPress={(event) => {
            updateSelectedLocation(event.nativeEvent.coordinate);
            setAccuracy(null);
          }}
        >
          {selectedCoordinate ? (
            <Marker
              coordinate={selectedCoordinate}
              draggable
              title="Memory Location"
              description="Drag this marker to adjust the location."
              onDrag={(event) => {
                updateSelectedLocation(event.nativeEvent.coordinate);
                setAccuracy(null);
              }}
              onDragEnd={(event) => {
                updateSelectedLocation(event.nativeEvent.coordinate);
                setAccuracy(null);
              }}
            />
          ) : null}
        </MapView>
      ) : (
        <View
          style={[
            styles.map,
            styles.mapLoading,
            { backgroundColor: theme.surfaceContainerLow },
          ]}
        >
          <ActivityIndicator size="large" color={theme.primary} />
          <AppText variant="bodyMedium" color={theme.onSurfaceVariant}>
            Getting your current location...
          </AppText>
        </View>
      )}

      <View
        style={[
          styles.bottomPanel,
          {
            backgroundColor: theme.surfaceContainer,
            borderTopColor: theme.outlineVariant,
            paddingBottom: Math.max(insets.bottom, 16),
          },
        ]}
      >
        <AppButton
          title={
            isGettingLocation ? "Getting Location..." : "Use My Current Location"
          }
          icon="locate-outline"
          variant="tonal"
          onPress={() => void handleUseCurrentLocation()}
          disabled={isGettingLocation}
        />

        <View style={styles.coordinatesBlock}>
          <AppText variant="titleMedium">Selected Coordinates</AppText>

          {selectedCoordinate ? (
            <>
              <AppText variant="bodyMedium" color={theme.onSurfaceVariant}>
                Latitude: {selectedCoordinate.latitude.toFixed(6)}
              </AppText>

              <AppText variant="bodyMedium" color={theme.onSurfaceVariant}>
                Longitude: {selectedCoordinate.longitude.toFixed(6)}
              </AppText>
            </>
          ) : (
            <AppText variant="bodyMedium" color={theme.onSurfaceVariant}>
              Tap anywhere on the map to pin a location.
            </AppText>
          )}

          {accuracy !== null ? (
            <AppText variant="caption" color={theme.success}>
              GPS accuracy: approximately {Math.round(accuracy)} metres
            </AppText>
          ) : null}
        </View>

        <AppButton
          title="Use This Location"
          icon="checkmark-circle-outline"
          onPress={handleConfirmLocation}
          disabled={!selectedCoordinate}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 4,
  },
  map: {
    flex: 1,
  },
  mapLoading: {
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  bottomPanel: {
    padding: 16,
    borderTopWidth: 1,
    gap: 14,
    elevation: 6,
  },
  coordinatesBlock: {
    gap: 4,
  },
});
