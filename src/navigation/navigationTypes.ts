import type { NavigatorScreenParams } from "@react-navigation/native";

export type Coordinate = {
  latitude: number;
  longitude: number;
};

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

  MemoryViewer: {
    memoryId: string;
    initialPhotoIndex?: number;
  };

  EditMemory: {
    memoryId: string;
  };

  SelectLocation:
    | {
        initialLatitude?: number;
        initialLongitude?: number;
        onSelect: (coordinate: Coordinate) => void;
      }
    | undefined;

  Login: undefined;
  Register: undefined;
};
