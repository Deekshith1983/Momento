import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from "react";
import { useColorScheme } from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  darkColors,
  fontFamilies,
  lightColors,
  motion,
  radius,
  shadows,
  spacing,
  typography,
  type ThemeColors,
  type ThemeMode,
  type ThemePreference,
} from "../theme";

const THEME_STORAGE_KEY = "@memory_map/theme_preference";

type ThemeContextType = {
  preference: ThemePreference;
  mode: ThemeMode;
  isDark: boolean;
  theme: ThemeColors;
  colors: ThemeColors;
  typography: typeof typography;
  fontFamilies: typeof fontFamilies;
  spacing: typeof spacing;
  radius: typeof radius;
  shadows: typeof shadows;
  motion: typeof motion;
  setThemePreference: (pref: ThemePreference) => void;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

type ThemeProviderProps = {
  children: ReactNode;
};

export function ThemeProvider({ children }: ThemeProviderProps) {
  const systemColorScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>("system");

  // Load persisted theme preference (system | light | dark) from AsyncStorage.
  useEffect(() => {
    let isMounted = true;

    async function loadPreference() {
      try {
        const stored = await AsyncStorage.getItem(THEME_STORAGE_KEY);

        if (
          isMounted &&
          (stored === "system" || stored === "light" || stored === "dark")
        ) {
          setPreferenceState(stored);
        }
      } catch (error) {
        console.log("Unable to load theme preference:", error);
      }
    }

    void loadPreference();

    return () => {
      isMounted = false;
    };
  }, []);

  const setThemePreference = useCallback((nextPref: ThemePreference) => {
    setPreferenceState(nextPref);
    void AsyncStorage.setItem(THEME_STORAGE_KEY, nextPref).catch((error) => {
      console.log("Unable to save theme preference:", error);
    });
  }, []);

  const mode: ThemeMode =
    preference === "system"
      ? systemColorScheme === "dark"
        ? "dark"
        : "light"
      : preference;

  const toggleTheme = useCallback(() => {
    const nextMode: ThemePreference = mode === "light" ? "dark" : "light";
    setThemePreference(nextMode);
  }, [mode, setThemePreference]);

  const colors = mode === "light" ? lightColors : darkColors;

  const contextValue = useMemo<ThemeContextType>(
    () => ({
      preference,
      mode,
      isDark: mode === "dark",
      theme: colors,
      colors,
      typography,
      fontFamilies,
      spacing,
      radius,
      shadows,
      motion,
      setThemePreference,
      toggleTheme,
    }),
    [preference, mode, colors, setThemePreference, toggleTheme],
  );

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }

  return context;
}
