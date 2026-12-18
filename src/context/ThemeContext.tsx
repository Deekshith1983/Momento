import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from "react";

import {
  darkTheme,
  lightTheme,
  ThemeColors,
  ThemeMode,
} from "../constants/theme";

import { getPreference, savePreference } from "../services/authTokenStorage";

const THEME_PREF_KEY = "theme_mode";

type ThemeContextType = {
  mode: ThemeMode;
  theme: ThemeColors;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

type ThemeProviderProps = {
  children: ReactNode;
};

export function ThemeProvider({ children }: ThemeProviderProps) {
  const [mode, setMode] = useState<ThemeMode>("light");

  // Load saved theme preference when the app opens.
  useEffect(() => {
    let isMounted = true;

    async function loadSavedTheme() {
      try {
        const savedMode = await getPreference(THEME_PREF_KEY);

        if (isMounted && (savedMode === "light" || savedMode === "dark")) {
          setMode(savedMode);
        }
      } catch (error) {
        console.log("Unable to load theme preference:", error);
      }
    }

    void loadSavedTheme();

    return () => {
      isMounted = false;
    };
  }, []);

  const toggleTheme = useCallback(() => {
    setMode((currentMode) => {
      const nextMode: ThemeMode = currentMode === "light" ? "dark" : "light";
      void savePreference(THEME_PREF_KEY, nextMode);
      return nextMode;
    });
  }, []);

  const theme = mode === "light" ? lightTheme : darkTheme;

  const contextValue = useMemo(
    () => ({
      mode,
      theme,
      toggleTheme,
    }),
    [mode, theme, toggleTheme],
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
