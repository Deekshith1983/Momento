import React, { useEffect, useState } from "react";

import { StatusBar, StyleSheet } from "react-native";

import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
} from "@react-navigation/native";

import { SafeAreaProvider } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import {
  BricolageGrotesque_600SemiBold,
  BricolageGrotesque_700Bold,
  useFonts,
} from "@expo-google-fonts/bricolage-grotesque";
import {
  PublicSans_400Regular,
  PublicSans_600SemiBold,
} from "@expo-google-fonts/public-sans";
import {
  SpaceMono_400Regular,
  SpaceMono_700Bold,
} from "@expo-google-fonts/space-mono";

import { ThemeProvider, useTheme } from "./src/context/ThemeContext";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import { SyncProvider } from "./src/context/SyncContext";

import RootNavigator from "./src/navigation/RootNavigator";
import SplashScreen from "./src/screens/auth/SplashScreen";

function AppShell() {
  const { mode, colors } = useTheme();
  const { isLoading: isAuthLoading } = useAuth();
  const [minSplashDone, setMinSplashDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMinSplashDone(true), 700);
    return () => clearTimeout(timer);
  }, []);

  const navigationTheme = {
    ...(mode === "dark" ? DarkTheme : DefaultTheme),

    colors: {
      ...(mode === "dark" ? DarkTheme.colors : DefaultTheme.colors),

      primary: colors.primary,
      background: colors.background,
      card: colors.surface,
      text: colors.onSurface,
      border: colors.outlineVariant,
      notification: colors.error,
    },
  };

  if (isAuthLoading || !minSplashDone) {
    return (
      <>
        <StatusBar
          barStyle={mode === "dark" ? "light-content" : "dark-content"}
        />
        <SplashScreen onContinue={() => setMinSplashDone(true)} />
      </>
    );
  }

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
  const [fontsLoaded, fontError] = useFonts({
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_700Bold,
    PublicSans_400Regular,
    PublicSans_600SemiBold,
    SpaceMono_400Regular,
    SpaceMono_700Bold,
  });

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AuthProvider>
            <SyncProvider>
              <AppShell />
            </SyncProvider>
          </AuthProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
