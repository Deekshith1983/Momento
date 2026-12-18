import React from "react";

import { StatusBar } from "react-native";

import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
} from "@react-navigation/native";

import { SafeAreaProvider } from "react-native-safe-area-context";

import { ThemeProvider, useTheme } from "./src/context/ThemeContext";

import RootNavigator from "./src/navigation/RootNavigator";

function AppNavigation() {
  const { mode, theme } = useTheme();

  const navigationTheme = {
    ...(mode === "dark" ? DarkTheme : DefaultTheme),

    colors: {
      ...(mode === "dark" ? DarkTheme.colors : DefaultTheme.colors),

      primary: theme.primary,
      background: theme.background,
      card: theme.surface,
      text: theme.text,
      border: theme.border,
      notification: theme.danger,
    },
  };

  return (
    <>
      <StatusBar
        barStyle={mode === "dark" ? "light-content" : "dark-content"}
      />

      <NavigationContainer theme={navigationTheme}>
        <RootNavigator />
      </NavigationContainer>
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppNavigation />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
