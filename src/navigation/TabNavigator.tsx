import React from "react";

import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import { Ionicons } from "@expo/vector-icons";

import { MainTabParamList } from "./navigationTypes";

import TimelineScreen from "../screens/timeline/TimelineScreen";
import MapScreen from "../screens/map/MapScreen";
import AddMemoryScreen from "../screens/memory/AddMemoryScreen";
import SettingsScreen from "../screens/settings/SettingsScreen";

import { useTheme } from "../context/ThemeContext";

const Tab = createBottomTabNavigator<MainTabParamList>();

const tabIcons = {
  Timeline: "time-outline",
  Map: "map-outline",
  AddMemory: "add-circle-outline",
  Settings: "settings-outline",
} as const;

export default function TabNavigator() {
  const { theme } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,

        tabBarIcon: ({ color, size }) => (
          <Ionicons name={tabIcons[route.name]} size={size} color={color} />
        ),

        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.muted,

        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
          height: 64,
          paddingTop: 6,
          paddingBottom: 6,
          elevation: 8,
        },

        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
        },
      })}
    >
      <Tab.Screen
        name="Timeline"
        component={TimelineScreen}
        options={{ title: "Timeline" }}
      />

      <Tab.Screen name="Map" component={MapScreen} options={{ title: "Map" }} />

      <Tab.Screen
        name="AddMemory"
        component={AddMemoryScreen}
        options={{ title: "Add" }}
      />

      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ title: "Settings" }}
      />
    </Tab.Navigator>
  );
}
