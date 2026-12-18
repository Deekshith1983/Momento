export type ThemeMode = "light" | "dark";

export type ThemeColors = {
  background: string;
  surface: string;
  card: string;
  text: string;
  muted: string;
  primary: string;
  border: string;
  success: string;
  danger: string;
};

export const lightTheme: ThemeColors = {
  background: "#F8F9FC",
  surface: "#FFFFFF",
  card: "#FFFFFF",
  text: "#243B70",
  muted: "#697386",
  primary: "#4267D5",
  border: "#E5E9F2",
  success: "#269B69",
  danger: "#DC4C4C",
};

export const darkTheme: ThemeColors = {
  background: "#121826",
  surface: "#1C2638",
  card: "#1C2638",
  text: "#F1F4FA",
  muted: "#A1AEC2",
  primary: "#86A5FF",
  border: "#344258",
  success: "#55C995",
  danger: "#FF7777",
};
