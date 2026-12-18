import React from "react";

import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import { BottomNavBar } from "../components/ui";
import { MainTabParamList } from "./navigationTypes";

import TimelineScreen from "../screens/timeline/TimelineScreen";
import MapScreen from "../screens/map/MapScreen";
import AddMemoryScreen from "../screens/memory/AddMemoryScreen";
import SettingsScreen from "../screens/settings/SettingsScreen";

const Tab = createBottomTabNavigator<MainTabParamList>();

export default function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
      }}
      tabBar={(props) => <BottomNavBar {...props} />}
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
        options={{ title: "Account" }}
      />
    </Tab.Navigator>
  );
}
