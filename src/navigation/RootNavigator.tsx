import React from "react";

import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { RootStackParamList } from "./navigationTypes";

import TabNavigator from "./TabNavigator";

import MemoryDetailsScreen from "../screens/memory/MemoryDetailsScreen";
import MemoryViewerScreen from "../screens/memory/MemoryViewerScreen";
import EditMemoryScreen from "../screens/memory/EditMemoryScreen";
import SelectLocationScreen from "../screens/location/SelectLocationScreen";
import LoginScreen from "../screens/auth/LoginScreen";
import RegisterScreen from "../screens/auth/RegisterScreen";
import ForgotPasswordScreen from "../screens/auth/ForgotPasswordScreen";
import ResetPasswordScreen from "../screens/auth/ResetPasswordScreen";
import SearchScreen from "../screens/timeline/SearchScreen";
import FilterScreen from "../screens/timeline/FilterScreen";
import CategoryMemoriesScreen from "../screens/timeline/CategoryMemoriesScreen";

import { useTheme } from "../context/ThemeContext";

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  const { colors } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: {
          backgroundColor: colors.surface,
        },
      }}
    >
      <Stack.Screen name="MainTabs" component={TabNavigator} />

      <Stack.Screen name="MemoryDetails" component={MemoryDetailsScreen} />

      <Stack.Screen
        name="MemoryViewer"
        component={MemoryViewerScreen}
        options={{
          presentation: "transparentModal",
          animation: "fade",
        }}
      />

      <Stack.Screen name="EditMemory" component={EditMemoryScreen} />

      <Stack.Screen name="SelectLocation" component={SelectLocationScreen} />

      <Stack.Screen name="Login" component={LoginScreen} />

      <Stack.Screen name="Register" component={RegisterScreen} />

      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />

      <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />

      <Stack.Screen name="Search" component={SearchScreen} />

      <Stack.Screen name="Filter" component={FilterScreen} />

      <Stack.Screen
        name="CategoryMemories"
        component={CategoryMemoriesScreen}
      />
    </Stack.Navigator>
  );
}
