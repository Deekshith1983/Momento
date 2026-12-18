import React from "react";

import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import type { RootStackParamList } from "../../navigation/navigationTypes";

import MemoryFormScreen from "./MemoryFormScreen";

type Props = NativeStackScreenProps<RootStackParamList, "EditMemory">;

export default function EditMemoryScreen({ navigation, route }: Props) {
  return (
    <MemoryFormScreen
      mode="edit"
      memoryId={route.params.memoryId}
      onCancel={() => navigation.goBack()}
      onSaved={() => navigation.goBack()}
    />
  );
}
