import React from "react";
import { Pressable, StyleSheet, View } from "react-native";

import {
  BottomTabBarProps,
  createBottomTabNavigator,
} from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { MainTabParamList } from "./navigationTypes";

import TimelineScreen from "../screens/timeline/TimelineScreen";
import MapScreen from "../screens/map/MapScreen";
import AddMemoryScreen from "../screens/memory/AddMemoryScreen";
import SettingsScreen from "../screens/settings/SettingsScreen";

import AppText from "../components/common/AppText";
import BlurSurface from "../components/common/BlurSurface";
import { useTheme } from "../context/ThemeContext";
import { triggerSelectionHaptic } from "../services/haptics";

const Tab = createBottomTabNavigator<MainTabParamList>();

const tabIcons: Record<
  keyof MainTabParamList,
  {
    active: keyof typeof Ionicons.glyphMap;
    inactive: keyof typeof Ionicons.glyphMap;
  }
> = {
  Timeline: { active: "images", inactive: "images-outline" },
  Map: { active: "map", inactive: "map-outline" },
  AddMemory: { active: "add-circle", inactive: "add-circle-outline" },
  Settings: { active: "settings", inactive: "settings-outline" },
};

function FloatingBlurTabBar({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const isMapTab = state.routes[state.index]?.name === "Map";

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.barOuter,
        isMapTab && styles.floatingOverlay,
        {
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      <BlurSurface
        intensity={75}
        style={[
          styles.bar,
          {
            borderColor: theme.outlineVariant,
          },
        ]}
      >
        <View style={styles.row}>
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const label =
              typeof options.title === "string" ? options.title : route.name;
            const isFocused = state.index === index;
            const iconPair = tabIcons[route.name as keyof MainTabParamList];

            const onPress = () => {
              void triggerSelectionHaptic();

              const event = navigation.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: isFocused }}
                accessibilityLabel={label}
                onPress={onPress}
                android_ripple={{ color: theme.ripple, borderless: true }}
                style={styles.tabItem}
              >
                <View
                  style={[
                    styles.indicatorPill,
                    isFocused && { backgroundColor: theme.secondaryContainer },
                  ]}
                >
                  <Ionicons
                    name={isFocused ? iconPair.active : iconPair.inactive}
                    size={22}
                    color={
                      isFocused
                        ? theme.onSecondaryContainer
                        : theme.onSurfaceVariant
                    }
                  />
                </View>

                <AppText
                  variant="labelMedium"
                  color={isFocused ? theme.onSurface : theme.onSurfaceVariant}
                  numberOfLines={1}
                >
                  {label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </BlurSurface>
    </View>
  );
}

export default function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
      }}
      tabBar={(props) => <FloatingBlurTabBar {...props} />}
    >
      <Tab.Screen
        name="Timeline"
        component={TimelineScreen}
        options={{ title: "Photos" }}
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
        options={{ title: "Settings" }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  barOuter: {
    paddingHorizontal: 12,
    paddingTop: 6,
  },
  floatingOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "transparent",
  },
  bar: {
    borderRadius: 28,
    elevation: 6,
  },
  row: {
    flexDirection: "row",
    paddingVertical: 6,
    paddingHorizontal: 6,
  },
  tabItem: {
    flex: 1,
    minHeight: 54,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  indicatorPill: {
    width: 56,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
});
