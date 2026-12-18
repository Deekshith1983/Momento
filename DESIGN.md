---
name: Memory Map
description: Offline-first location-based memory journal designed around calm clarity, map-anchored storytelling, and crisp layered cards.
colors:
  atlas-cobalt: "#4267D5"
  atlas-cobalt-dark: "#86A5FF"
  paper-mist: "#F8F9FC"
  pure-surface: "#FFFFFF"
  ink-navy: "#243B70"
  slate-muted: "#697386"
  mist-border: "#E5E9F2"
  night-slate: "#121826"
  deep-harbor: "#1C2638"
  frost-ink: "#F1F4FA"
  steel-muted: "#A1AEC2"
  slate-border: "#344258"
  sage-emerald: "#269B69"
  sage-emerald-dark: "#55C995"
  crimson-coral: "#DC4C4C"
  coral-soft: "#FF7777"
  cat-travel: "#2196F3"
  cat-family: "#E91E63"
  cat-milestone: "#9C27B0"
  cat-food: "#FF9800"
  cat-other: "#607D8B"
typography:
  title:
    fontFamily: "System"
    fontSize: "26px"
    fontWeight: "700"
  subtitle:
    fontFamily: "System"
    fontSize: "19px"
    fontWeight: "600"
  body:
    fontFamily: "System"
    fontSize: "15px"
    fontWeight: "400"
    lineHeight: 1.53
  caption:
    fontFamily: "System"
    fontSize: "12px"
    fontWeight: "400"
rounded:
  sm: "8px"
  md: "10px"
  lg: "12px"
  xl: "16px"
  pill: "20px"
spacing:
  xs: "6px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
components:
  button-primary:
    backgroundColor: "{colors.atlas-cobalt}"
    textColor: "{colors.pure-surface}"
    rounded: "{rounded.lg}"
    padding: "12px 20px"
    height: "48px"
  button-secondary:
    backgroundColor: "{colors.pure-surface}"
    textColor: "{colors.atlas-cobalt}"
    rounded: "{rounded.lg}"
    padding: "12px 20px"
    height: "48px"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.atlas-cobalt}"
    rounded: "{rounded.lg}"
    padding: "12px 20px"
    height: "48px"
  card-default:
    backgroundColor: "{colors.pure-surface}"
    textColor: "{colors.ink-navy}"
    rounded: "{rounded.xl}"
    padding: "18px"
  input-default:
    backgroundColor: "transparent"
    textColor: "{colors.ink-navy}"
    rounded: "{rounded.md}"
    padding: "12px 14px"
  chip-default:
    backgroundColor: "{colors.pure-surface}"
    textColor: "{colors.ink-navy}"
    rounded: "{rounded.pill}"
    padding: "10px 16px"
  chip-selected:
    backgroundColor: "{colors.atlas-cobalt}"
    textColor: "{colors.pure-surface}"
    rounded: "{rounded.pill}"
    padding: "10px 16px"
  tab-bar:
    backgroundColor: "{colors.pure-surface}"
    textColor: "{colors.atlas-cobalt}"
    height: "64px"
    padding: "6px 0px"
---

# Design System: Memory Map

## Overview
**Creative North Star: "The Field Journal"**

Memory Map is built like a calm, reliable field journal where personal writing, photographs, and geographic coordinates sit together without visual clutter. Because users open the app both outdoors on the move and offline when revisiting past trips, every screen prioritizes immediate legibility, generous touch targets, and quiet structure over decorative chrome.

The system pairs cool archival paper neutrals in light mode with deep night-slate surfaces in dark mode, anchored by Atlas Cobalt for primary actions and restrained category pigments reserved strictly for memory pins and filter chips. Rather than relying on heavy gradients or dramatic floating stacks, the interface stays Crisp & Layered: subtle 1px hairline borders define containers cleanly across both themes, while modest elevation lifts only interactive cards and map overlays.

**Key Characteristics:**
- **Calm Archival Surfaces:** Cool off-white Paper Mist (`#F8F9FC`) and crisp white cards in light mode, paired with Night Slate (`#121826`) and Deep Harbor (`#1C2638`) in dark mode.
- **Purposeful Color Restraint:** Atlas Cobalt leads all interactive actions while vivid category hues appear only on map markers, dots, and filter chips.
- **Crisp & Layered Depth:** Hairline 1px borders carry structure everywhere; gentle elevation separates cards and map overlays from the canvas.
- **Mobile-First Ergonomics:** Minimum 48px button heights, 20px screen gutters, and platform-native System typography tuned for fast scanning.

## Colors
Memory Map uses a dual-mode semantic palette driven by `ThemeContext`, keeping accents focused so photos and map pins stand out naturally.

### Primary
- **Atlas Cobalt** (`#4267D5` light / `#86A5FF` dark): Primary buttons, outline button labels, active bottom-tab icons, and active sync highlights.

### Secondary (Category Accents)
- **Travel Azure** (`#2196F3`): Map markers, indicator dots, and filter chips for `Travel` memories.
- **Family Rose** (`#E91E63`): Map markers, indicator dots, and filter chips for `Family` memories.
- **Milestone Plum** (`#9C27B0`): Map markers, indicator dots, and filter chips for `Milestone` memories.
- **Food Amber** (`#FF9800`): Map markers, indicator dots, and filter chips for `Food` memories.
- **Other Slate** (`#607D8B`): Map markers, indicator dots, and filter chips for `Other` memories.

### Neutral & Semantic Status
- **Paper Mist** (`#F8F9FC` light) / **Night Slate** (`#121826` dark): Root screen background inside `ScreenContainer`.
- **Pure Surface** (`#FFFFFF` light) / **Deep Harbor** (`#1C2638` dark): Card surfaces, navigation headers, and bottom tab bar background.
- **Ink Navy** (`#243B70` light) / **Frost Ink** (`#F1F4FA` dark): Primary headings and body copy.
- **Slate Muted** (`#697386` light) / **Steel Muted** (`#A1AEC2` dark): Secondary dates, captions, coordinates, and helper text.
- **Mist Border** (`#E5E9F2` light) / **Slate Border** (`#344258` dark): Hairline 1px card, input, and tab-bar dividers.
- **Sage Emerald** (`#269B69` light / `#55C995` dark): Online status, completed sync confirmation, and synced memory badges.
- **Crimson Coral** (`#DC4C4C` light / `#FF7777` dark): Validation errors, offline/sync failure alerts, and photo removal actions.

### Named Rules
**The Category-Only Pigment Rule.** Category hues (`#2196F3`, `#E91E63`, `#9C27B0`, `#FF9800`, `#607D8B`) are reserved strictly for map markers, filter chips, and category labels; never use them as full-screen backgrounds or primary CTA fills.

## Typography
**Display / Body / Caption Fonts:** Platform-native `System` sans-serif across all roles so text renders cleanly on Android and iOS without custom font-loading delay.

### Hierarchy
- **Title** (`700` bold, `26px`): Screen headings (`Timeline`, `Settings`, `Memory Details`, `Log In`) and major page introductions.
- **Subtitle** (`600` semibold, `19px`): Section titles, card headings, form labels, and Timeline month-year group headers.
- **Body** (`400` regular, `15px`, `23px` line-height): Memory descriptions, empty-state copy, and settings explanations.
- **Caption** (`400` regular, `12px`): Sync status indicators, coordinate readouts, field labels, and helper notes.

## Layout
Screens wrap content in `ScreenContainer` (`SafeAreaView` with `20px` uniform horizontal and vertical padding) so content respects Android system insets and breathes comfortably across small and large Android screen sizes. Form-heavy screens (`MemoryFormScreen`, `LoginScreen`, `RegisterScreen`) pair `ScrollView` with `KeyboardAvoidingView` so active inputs remain visible above the soft keyboard. Vertical stacks inside scroll views use `16px` (`Settings`, `Timeline` lists, `MemoryDetails`) to `20px` (`MemoryForm`) gaps, while form fields keep tighter `6px` to `8px` label-to-input spacing.

- **Android Material 3 & System Navigation:** Screens align with Material Design 3 spacing rhythm (`4px`/`8px`/`12px`/`16px`/`20px`), `48dp` (`48px`) minimum interactive touch targets, and native Android stack/tab back-gesture navigation (`React Navigation`).
- **Timeline & Forms:** Single-column mobile rhythm with `10px` gaps for multi-column date inputs and 2-up photo action buttons, and `10px`–`12px` wrap grids for photo thumbnails.
- **Map Workspace:** Full-bleed `MapView` beneath a compact `20px`-padded top header, with status banners pinned `20px` from top/sides and the selected memory preview card docked `20px` above the bottom edge with `16px` side margins.

## Elevation & Depth
Memory Map follows a **Crisp & Layered** depth model: 1px hairline borders (`borderWidth: 1`) carry structural separation across cards and inputs, while gentle elevation separates interactive containers and floating map panels from the canvas.

### Shadow Vocabulary
- **Card Surface Lift** (Android `elevation: 2`; iOS `0 2px 6px rgba(0, 0, 0, 0.08)`): Applied to `AppCard` containers in feeds and settings.
- **Map Overlay Lift** (Android `elevation: 4`): Applied to map loading, error, and empty-state banners floating over `MapView`.
- **Map Preview & Tab Bar Lift** (Android `elevation: 6` on selected marker preview card; `elevation: 8` on bottom tab bar): Anchors primary navigation and floating map selection cards above scroll and map layers.

### Named Rules
**The Hairline-First Depth Rule.** Pair every `AppCard` and map preview card with a `1px` theme border (`#E5E9F2` light / `#344258` dark) before adding shadow or elevation so containers stay crisp in dark mode where shadows naturally recede.

## Shapes
Corner radii scale proportionally with container size so small controls feel crisp while large cards feel approachable:
- **Action Controls & Inline Buttons** (`8px`–`9px` radius): Map retry buttons, preview action buttons, and compact date inputs.
- **Form Fields & Status Banners** (`10px` radius): Text inputs, calendar container, photo thumbnails, and the Timeline sync banner.
- **Primary Buttons** (`12px` radius): `AppButton` actions across all screens.
- **Cards & Floating Overlays** (`14px`–`16px` radius): `AppCard` (`16px`), map status overlays (`14px`), and the map preview card (`16px`).
- **Chips & Circular Badges** (`20px`–`24px` pill radius): Category filter chips, category selection chips, and circular calendar day selection pills.

## Components
- **Primary / Secondary / Outline Buttons (`AppButton`):** Full-tap `48px` minimum height, `12px` radius, `20px` horizontal by `12px` vertical padding, `15px` semibold label. Primary fills with Atlas Cobalt (`#4267D5` / `#86A5FF`) and `#FFFFFF` text; Outline uses transparent fill with `1px` primary border; pressed state dims to `0.8` opacity and disabled dims to `0.5`.
- **Content Cards (`AppCard`):** Surface-colored container (`#FFFFFF` / `#1C2638`) with `18px` padding, `16px` radius, `1px` border, and Card Surface Lift (`elevation: 2`).
- **Text Inputs:** Transparent background with `1px` border (`#E5E9F2` / `#344258` or `#A0A7B4`), `10px` radius, `12px`–`14px` horizontal by `12px` vertical padding, and `15px`–`16px` text.
- **Category Chips:** Pill-shaped (`20px` radius) `1px` bordered pressables (`10px` × `16px` padding in forms; `8px` × `12px` with an `8px` category dot in Timeline filters) that invert to solid accent fill with `#FFFFFF` label when selected.
- **Bottom Tab Bar (`TabNavigator`):** `64px` height, `6px` vertical padding, surface background with `1px` top border (`#E5E9F2` / `#344258`), `elevation: 8`, `Ionicons` outline icons, and `11px` semibold labels tinted Atlas Cobalt when active and muted slate when inactive.
- **Map Preview Card (`MapScreen`):** Floating `16px`-radius card pinned `20px` from the bottom with `16px` padding, `1px` border, `elevation: 6`, category dot + header row, 2-line bold title, date/location metadata, and full-width primary action button.

## Do's and Don'ts

### Do:
- **Do** read every surface, text, border, and semantic color from `useTheme()` so light and dark modes stay synchronized across all screens.
- **Do** align interactive sizing and ergonomics with Android Material Design 3: keep `AppButton` and tappable controls at least `48dp` (`48px`) tall and wrap screen content in `ScreenContainer` (`20px` padding with `SafeAreaView` system-inset handling).
- **Do** wrap scrollable forms with `KeyboardAvoidingView` and preserve native Android back-gesture and system-bar behavior across screens.
- **Do** pair cards and floating map overlays with a `1px` border (`theme.border`) alongside modest elevation (`2`–`6`).
- **Do** use category colors strictly for category dots, filter chips, and map pins so Atlas Cobalt remains the clear primary action color.

### Don't:
- **Don't** hardcode light-mode hex values (`#202938`, `#697386`, `#A0A7B4`) in inputs or screens; use `theme.text`, `theme.muted`, and `theme.border` instead.
- **Don't** stack heavy drop shadows on dark-mode cards or introduce decorative gradients behind journal text.
- **Don't** shrink primary buttons below `48dp` (`48px`) height, obscure form inputs under the Android keyboard, or compress form field gaps below `6px`.
