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

import { useTheme } from "../context/ThemeContext";

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  const { theme } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: theme.surfaceContainer,
        },

        headerTintColor: theme.onSurface,
        headerShadowVisible: false,

        headerTitleStyle: {
          fontWeight: "600",
          fontSize: 20,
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
        name="MemoryViewer"
        component={MemoryViewerScreen}
        options={{
          headerShown: false,
          presentation: "transparentModal",
          animation: "fade",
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

      <Stack.Screen
        name="Login"
        component={LoginScreen}
        options={{
          title: "Log In",
        }}
      />

      <Stack.Screen
        name="Register"
        component={RegisterScreen}
        options={{
          title: "Create Account",
        }}
      />
    </Stack.Navigator>
  );
}
