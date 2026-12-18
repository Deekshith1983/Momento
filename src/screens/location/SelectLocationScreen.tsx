import React, { useEffect, useRef, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import MapView, { Marker, Region } from "react-native-maps";

import type { NativeStackScreenProps } from "@react-navigation/native-stack";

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
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Choose Memory Location</Text>

        <Text style={styles.subtitle}>
          Tap the map or drag the marker to select a location.
        </Text>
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
              draggable={true}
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
        <View style={[styles.map, styles.mapLoading]}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.subtitle}>Getting your current location...</Text>
        </View>
      )}

      <View style={styles.bottomPanel}>
        <Pressable
          style={[
            styles.locationButton,
            isGettingLocation && styles.disabledButton,
          ]}
          onPress={handleUseCurrentLocation}
          disabled={isGettingLocation}
        >
          {isGettingLocation ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.locationButtonText}>
              Use My Current Location
            </Text>
          )}
        </Pressable>

        <Text style={styles.coordinateTitle}>Selected Coordinates</Text>

        {selectedCoordinate ? (
          <>
            <Text style={styles.coordinateText}>
              Latitude: {selectedCoordinate.latitude.toFixed(6)}
            </Text>

            <Text style={styles.coordinateText}>
              Longitude: {selectedCoordinate.longitude.toFixed(6)}
            </Text>
          </>
        ) : null}

        {accuracy !== null ? (
          <Text style={styles.accuracyText}>
            GPS accuracy: approximately {Math.round(accuracy)} metres
          </Text>
        ) : null}

        <Pressable
          style={[
            styles.confirmButton,
            !selectedCoordinate && styles.disabledButton,
          ]}
          onPress={handleConfirmLocation}
          disabled={!selectedCoordinate}
        >
          <Text style={styles.locationButtonText}>Use This Location</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  title: {
    fontSize: 21,
    fontWeight: "700",
    color: "#172033",
  },
  subtitle: {
    marginTop: 5,
    fontSize: 13,
    color: "#697386",
  },
  map: {
    flex: 1,
  },
  mapLoading: {
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    backgroundColor: "#F3F4F6",
  },
  bottomPanel: {
    padding: 18,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  locationButton: {
    minHeight: 48,
    borderRadius: 10,
    backgroundColor: "#2563EB",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  confirmButton: {
    minHeight: 48,
    borderRadius: 10,
    backgroundColor: "#059669",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
  },
  disabledButton: {
    opacity: 0.7,
  },
  locationButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },
  coordinateTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#172033",
    marginBottom: 7,
  },
  coordinateText: {
    fontSize: 13,
    color: "#374151",
    marginBottom: 4,
  },
  accuracyText: {
    marginTop: 5,
    fontSize: 12,
    color: "#059669",
  },
});
