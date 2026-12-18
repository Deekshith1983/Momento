import type { NavigatorScreenParams } from "@react-navigation/native";

export type MainTabParamList = {
  Timeline: undefined;
  Map: undefined;
  AddMemory: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;

  MemoryDetails: {
    memoryId: string;
  };

  EditMemory: {
    memoryId: string;
  };

  SelectLocation:
    | {
        initialLatitude?: number;
        initialLongitude?: number;
      }
    | undefined;
};
