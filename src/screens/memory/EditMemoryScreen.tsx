import React from "react";

import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import type {
  Coordinate,
  RootStackParamList,
} from "../../navigation/navigationTypes";

import MemoryFormScreen from "./MemoryFormScreen";

type Props = NativeStackScreenProps<RootStackParamList, "EditMemory">;

export default function EditMemoryScreen({ navigation, route }: Props) {
  function handleChooseLocation(
    initialCoordinate: Coordinate | null,
    onSelect: (coordinate: Coordinate) => void,
  ) {
    navigation.navigate("SelectLocation", {
      initialLatitude: initialCoordinate?.latitude,
      initialLongitude: initialCoordinate?.longitude,
      onSelect,
    });
  }

  return (
    <MemoryFormScreen
      mode="edit"
      memoryId={route.params.memoryId}
      onChooseLocation={handleChooseLocation}
      onCancel={() => navigation.goBack()}
      onSaved={() => navigation.goBack()}
      onDeleted={() => navigation.navigate("MainTabs", { screen: "Timeline" })}
    />
  );
}
