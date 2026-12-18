import React from "react";

import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { RootStackParamList } from "./navigationTypes";

import TabNavigator from "./TabNavigator";

import MemoryDetailsScreen from "../screens/memory/MemoryDetailsScreen";
import EditMemoryScreen from "../screens/memory/EditMemoryScreen";
import SelectLocationScreen from "../screens/location/SelectLocationScreen";

import { useTheme } from "../context/ThemeContext";

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  const { theme } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: theme.surface,
        },

        headerTintColor: theme.text,

        headerTitleStyle: {
          fontWeight: "700",
        },

        contentStyle: {
          backgroundColor: theme.background,
        },
      }}
    >
      <Stack.Screen
        name="MainTabs"
        component={TabNavigator}
        options={{
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="MemoryDetails"
        component={MemoryDetailsScreen}
        options={{
          title: "Memory Details",
        }}
      />

      <Stack.Screen
        name="EditMemory"
        component={EditMemoryScreen}
        options={{
          title: "Edit Memory",
        }}
      />

      <Stack.Screen
        name="SelectLocation"
        component={SelectLocationScreen}
        options={{
          title: "Select Location",
        }}
      />
    </Stack.Navigator>
  );
}
