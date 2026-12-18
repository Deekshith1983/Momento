import React from "react";

import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";

import type { MainTabParamList } from "../../navigation/navigationTypes";

import MemoryFormScreen from "./MemoryFormScreen";

type Props = BottomTabScreenProps<MainTabParamList, "AddMemory">;

export default function AddMemoryScreen({ navigation }: Props) {
  return (
    <MemoryFormScreen
      mode="create"
      onCancel={() => navigation.navigate("Timeline")}
      onSaved={() => navigation.navigate("Timeline")}
    />
  );
}
