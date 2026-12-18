import React from "react";

import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import type {
  Coordinate,
  MainTabParamList,
  RootStackParamList,
} from "../../navigation/navigationTypes";

import MemoryFormScreen from "./MemoryFormScreen";

type Props = BottomTabScreenProps<MainTabParamList, "AddMemory">;

export default function AddMemoryScreen({ navigation }: Props) {
  const rootNavigation =
    navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();

  function handleChooseLocation(
    initialCoordinate: Coordinate | null,
    onSelect: (coordinate: Coordinate) => void,
  ) {
    rootNavigation?.navigate("SelectLocation", {
      initialLatitude: initialCoordinate?.latitude,
      initialLongitude: initialCoordinate?.longitude,
      onSelect,
    });
  }

  return (
    <MemoryFormScreen
      mode="create"
      onChooseLocation={handleChooseLocation}
      onCancel={() => navigation.navigate("Timeline")}
      onSaved={() => navigation.navigate("Timeline")}
    />
  );
}
