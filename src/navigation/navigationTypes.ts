import type { NavigatorScreenParams } from "@react-navigation/native";

import type { MemoryCategory } from "../types/memory";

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
  ForgotPassword: undefined;
  ResetPassword: { email?: string } | undefined;

  Search: { initialQuery?: string } | undefined;
  Filter:
    | {
        selectedCategories?: MemoryCategory[];
        startDate?: string;
        endDate?: string;
      }
    | undefined;
  CategoryMemories: {
    category?: MemoryCategory;
    categories?: MemoryCategory[];
    startDate?: string;
    endDate?: string;
    onlyWithPhotos?: boolean;
    onlyWithGps?: boolean;
    pendingOnly?: boolean;
  };
};
