import type { MemoryCategory } from "../types/memory";

export const CATEGORIES: MemoryCategory[] = [
  "Travel",
  "Family",
  "Milestone",
  "Food",
  "Other",
];

// Harmonized Fieldbook M3 accent colors for map pins & category badges.
export const CATEGORY_COLORS: Record<MemoryCategory, string> = {
  Travel: "#004D62", // Coastal Slate (Tertiary)
  Family: "#7D2B0B", // Terracotta (Primary)
  Milestone: "#45664E", // Sage (Secondary)
  Food: "#9C4221", // Terracotta Container
  Other: "#56423C", // Fieldbook Bark
};

export const CATEGORY_ICONS: Record<
  MemoryCategory,
  | "compass-outline"
  | "heart-outline"
  | "trail-sign-outline"
  | "restaurant-outline"
  | "bookmark-outline"
> = {
  Travel: "compass-outline",
  Family: "heart-outline",
  Milestone: "trail-sign-outline",
  Food: "restaurant-outline",
  Other: "bookmark-outline",
};
