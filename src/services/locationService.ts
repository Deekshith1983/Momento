import * as Location from "expo-location";

export type CurrentCoordinates = {
  latitude: number;
  longitude: number;
  accuracy: number | null;
};

export async function getCurrentDeviceLocation(): Promise<CurrentCoordinates> {
  // Ask for permission only when this function is called by the user.
  const permission = await Location.requestForegroundPermissionsAsync();

  if (permission.status !== "granted") {
    if (!permission.canAskAgain) {
      throw new Error(
        "Location permission is disabled. Please enable it in your device settings.",
      );
    }

    throw new Error(
      "Location permission was denied. Allow location access to use your current location.",
    );
  }

  // Get one location reading; the app does not track the user continuously.
  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.High,
  });

  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracy: position.coords.accuracy,
  };
}
