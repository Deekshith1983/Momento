import type { MemoryCategory } from "../types/memory";

export const CATEGORIES: MemoryCategory[] = [
  "Travel",
  "Family",
  "Milestone",
  "Food",
  "Other",
];

export const CATEGORY_COLORS: Record<MemoryCategory, string> = {
  Travel: "#2E86DE",
  Family: "#E84393",
  Milestone: "#8E44AD",
  Food: "#F39C12",
  Other: "#5C7388",
};

export const CATEGORY_ICONS: Record<
  MemoryCategory,
  "airplane-outline" | "heart-outline" | "trophy-outline" | "restaurant-outline" | "bookmark-outline"
> = {
  Travel: "airplane-outline",
  Family: "heart-outline",
  Milestone: "trophy-outline",
  Food: "restaurant-outline",
  Other: "bookmark-outline",
};
