import React, { useCallback, useMemo, useState } from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from "react-native";

import {
  CompositeNavigationProp,
  useFocusEffect,
  useNavigation,
} from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";

import AppText from "../../components/common/AppText";
import ScreenContainer from "../../components/common/ScreenContainer";
import {
  Button,
  Card,
  Dialog,
  SyncBadge,
  TopAppBar,
} from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { useSync } from "../../context/SyncContext";
import { useTheme } from "../../context/ThemeContext";
import type {
  MainTabParamList,
  RootStackParamList,
} from "../../navigation/navigationTypes";
import { API_BASE_URL } from "../../services/apiClient";
import { checkApiHealth } from "../../services/apiHealthService";
import { triggerConfirmHaptic, triggerSelectionHaptic } from "../../services/haptics";
import type { ThemePreference } from "../../theme";

type SettingsNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, "Settings">,
  NativeStackNavigationProp<RootStackParamList>
>;

function formatSyncTimestamp(isoString: string | null): string {
  if (!isoString) {
    return "Never synced";
  }

  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  return date.toLocaleString();
}

export default function SettingsScreen() {
  const navigation = useNavigation<SettingsNavigationProp>();
  const {
    colors,
    isDark,
    preference,
    radius,
    setThemePreference,
    spacing,
    toggleTheme,
  } = useTheme();
  const { user, isAuthenticated, authNotice, logout } = useAuth();
  const {
    isOnline,
    isSyncing,
    autoSyncEnabled,
    stats,
    lastSyncAt,
    syncError,
    lastSyncMessage,
    syncNow,
    refreshSyncStatus,
    setAutoSyncEnabled,
  } = useSync();

  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [cacheNotice, setCacheNotice] = useState("");
  const [connectionResult, setConnectionResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useFocusEffect(
    useCallback(() => {
      void refreshSyncStatus();
    }, [refreshSyncStatus]),
  );

  async function handleTestConnection() {
    try {
      setIsTestingConnection(true);
      setConnectionResult(null);

      const response = await checkApiHealth();
      setConnectionResult({
        ok: response.success && response.database === "connected",
        message: `${response.message} (Database: ${response.database})`,
      });
    } catch (error) {
      setConnectionResult({
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Unable to connect to backend.",
      });
    } finally {
      setIsTestingConnection(false);
    }
  }

  async function handleClearImageCache() {
    try {
      await Image.clearDiskCache();
      await Image.clearMemoryCache();
      void triggerConfirmHaptic();
      setCacheNotice("Image cache cleared safely.");
    } catch {
      setCacheNotice("Cache already empty.");
    }
  }

  async function handleConfirmLogout() {
    setShowLogoutDialog(false);
    await logout();
  }

  const userInitials = useMemo(() => {
    if (!user?.name) {
      return "MM";
    }
    return user.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("");
  }, [user?.name]);

  const syncBadgeState = useMemo(() => {
    if (isSyncing) return "syncing" as const;
    if (syncError) return "error" as const;
    if (!isOnline) return "offline" as const;
    if (stats.pendingChanges > 0) return "pending" as const;
    return "synced" as const;
  }, [isOnline, isSyncing, stats.pendingChanges, syncError]);

  const syncedRatio =
    stats.totalMemories > 0
      ? Math.min(1, Math.max(0.08, stats.syncedMemories / stats.totalMemories))
      : 0;
  const pendingRatio =
    stats.totalMemories > 0 && stats.pendingChanges > 0
      ? Math.min(1 - syncedRatio, Math.max(0.08, stats.pendingChanges / stats.totalMemories))
      : 0;

  return (
    <ScreenContainer padded={false} edges={["top"]}>
      {/* Top App Bar matching account_settings/code.html */}
      <TopAppBar
        title="Account & Settings"
        subtitle={<SyncBadge state={syncBadgeState} />}
        rightSlot={
          <Button
            variant="icon"
            icon={isDark ? "sunny-outline" : "moon-outline"}
            accessibilityLabel={
              isDark ? "Switch to light theme" : "Switch to dark theme"
            }
            onPress={toggleTheme}
          />
        }
      />

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: spacing.pageMargin,
          paddingTop: spacing.gutterLg,
          paddingBottom: spacing.section,
          gap: spacing.gutterXl,
        }}
      >
        {/* 1. Account Information */}
        <View style={{ gap: spacing.gutterSm }}>
          <AppText
            variant="labelSm"
            color={colors.onSurfaceVariant}
            style={styles.uppercaseHeading}
          >
            Account
          </AppText>

          {authNotice ? (
            <Card
              variant="outlined"
              style={{
                backgroundColor: colors.errorContainer,
                borderColor: colors.error,
              }}
            >
              <AppText variant="bodySm" color={colors.onErrorContainer}>
                {authNotice}
              </AppText>
            </Card>
          ) : null}

          <Card variant="elevated">
            {isAuthenticated && user ? (
              <View style={[styles.accountHeaderRow, { gap: spacing.gutterMd }]}>
                <View
                  style={[
                    styles.avatarLarge,
                    {
                      backgroundColor: colors.secondaryContainer,
                      borderColor: colors.outlineVariant,
                      borderRadius: radius.full,
                    },
                  ]}
                >
                  <AppText
                    variant="headlineMd"
                    color={colors.onSecondaryContainer}
                  >
                    {userInitials}
                  </AppText>
                </View>

                <View style={styles.accountTextWrap}>
                  <AppText variant="titleMd" numberOfLines={1}>
                    {user.name}
                  </AppText>
                  <AppText
                    variant="bodySm"
                    color={colors.onSurfaceVariant}
                    numberOfLines={1}
                  >
                    {user.email}
                  </AppText>
                  <AppText variant="monoSm" color={colors.secondary}>
                    {stats.totalMemories} memories · Sync ready
                  </AppText>
                </View>
              </View>
            ) : (
              <View style={{ gap: spacing.gutterMd }}>
                <AppText variant="bodyMd" color={colors.onSurfaceVariant}>
                  You are currently using Memory Map offline. Sign in or create an
                  account to synchronize your memories across devices.
                </AppText>
                <View style={[styles.authButtonsRow, { gap: spacing.gutterSm }]}>
                  <Button
                    variant="primary"
                    title="Log in"
                    icon="log-in-outline"
                    onPress={() => navigation.navigate("Login")}
                    style={styles.flexBtn}
                  />
                  <Button
                    variant="secondary"
                    title="Create account"
                    icon="person-add-outline"
                    onPress={() => navigation.navigate("Register")}
                    style={styles.flexBtn}
                  />
                </View>
              </View>
            )}
          </Card>
        </View>

        {/* 2. Theme Preference (3-column segmented control) */}
        <View style={{ gap: spacing.gutterSm }}>
          <AppText
            variant="labelSm"
            color={colors.onSurfaceVariant}
            style={styles.uppercaseHeading}
          >
            Theme preference
          </AppText>

          <View
            style={[
              styles.segmentedTrack,
              {
                backgroundColor: colors.surfaceContainerLow,
                borderColor: colors.outlineVariant,
                borderRadius: radius.default,
                padding: spacing.gutterXs,
                gap: spacing.gutterXs,
              },
            ]}
          >
            {(
              [
                { key: "system", label: "System", icon: "contrast-outline" },
                { key: "light", label: "Light", icon: "sunny-outline" },
                { key: "dark", label: "Dark", icon: "moon-outline" },
              ] as Array<{
                key: ThemePreference;
                label: string;
                icon: keyof typeof Ionicons.glyphMap;
              }>
            ).map((option) => {
              const selected = preference === option.key;
              return (
                <Pressable
                  key={option.key}
                  onPress={() => {
                    void triggerSelectionHaptic();
                    setThemePreference(option.key);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={`${option.label} theme`}
                  style={[
                    styles.segmentedOption,
                    {
                      borderRadius: radius.sm,
                      backgroundColor: selected
                        ? colors.secondaryContainer
                        : "transparent",
                    },
                  ]}
                >
                  <Ionicons
                    name={option.icon}
                    size={16}
                    color={
                      selected
                        ? colors.onSecondaryContainer
                        : colors.onSurfaceVariant
                    }
                  />
                  <AppText
                    variant="labelSm"
                    color={
                      selected
                        ? colors.onSecondaryContainer
                        : colors.onSurfaceVariant
                    }
                  >
                    {option.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* 3. Cloud Synchronization */}
        <View style={{ gap: spacing.gutterSm }}>
          <AppText
            variant="labelSm"
            color={colors.onSurfaceVariant}
            style={styles.uppercaseHeading}
          >
            Cloud synchronization
          </AppText>

          <Card variant="tinted" style={styles.groupedCard}>
            {/* Primary Sync Row */}
            <View
              style={[
                styles.groupedRow,
                {
                  padding: spacing.gutterLg,
                  borderBottomColor: colors.outlineVariant,
                  borderBottomWidth: 1,
                },
              ]}
            >
              <View style={styles.rowTextWrap}>
                <AppText variant="titleMd">
                  {stats.pendingChanges > 0
                    ? `${stats.pendingChanges} pending ${
                        stats.pendingChanges === 1 ? "change" : "changes"
                      }`
                    : "All memories synced"}
                </AppText>
                <AppText variant="monoSm" color={colors.onSurfaceVariant}>
                  Last sync: {formatSyncTimestamp(lastSyncAt)}
                </AppText>
              </View>

              <Button
                variant="secondary"
                title={isSyncing ? "Syncing..." : "Sync now"}
                icon="sync-outline"
                disabled={!isAuthenticated || !isOnline || isSyncing}
                onPress={() => void syncNow(true)}
              />
            </View>

            {/* Auto-Sync Toggle */}
            <View
              style={[
                styles.groupedRow,
                {
                  paddingHorizontal: spacing.gutterLg,
                  paddingVertical: spacing.gutterMd,
                  borderBottomColor: colors.outlineVariant,
                  borderBottomWidth: 1,
                },
              ]}
            >
              <View style={styles.rowTextWrap}>
                <AppText variant="bodyMd">Auto-sync when online</AppText>
                <AppText variant="bodySm" color={colors.onSurfaceVariant}>
                  Sync automatically on startup and reconnect
                </AppText>
              </View>

              <Switch
                value={autoSyncEnabled}
                onValueChange={(value) => {
                  void triggerSelectionHaptic();
                  void setAutoSyncEnabled(value);
                }}
                trackColor={{
                  false: colors.surfaceContainerHighest,
                  true: colors.secondaryContainer,
                }}
                thumbColor={autoSyncEnabled ? colors.primary : colors.outline}
              />
            </View>

            {/* Connection & Server Test Row */}
            <View
              style={[
                styles.groupedRow,
                {
                  paddingHorizontal: spacing.gutterLg,
                  paddingVertical: spacing.gutterMd,
                },
              ]}
            >
              <View style={styles.rowTextWrap}>
                <AppText variant="bodyMd">
                  Status: {isOnline ? "Online" : "Offline"}
                </AppText>
                <AppText
                  variant="monoSm"
                  color={colors.onSurfaceVariant}
                  numberOfLines={1}
                >
                  {API_BASE_URL}
                </AppText>
              </View>

              <Button
                variant="text"
                title={isTestingConnection ? "Testing..." : "Test server"}
                disabled={isTestingConnection}
                onPress={() => void handleTestConnection()}
              />
            </View>
          </Card>

          {isSyncing ? (
            <View style={[styles.statusNoticeRow, { gap: spacing.gutterSm }]}>
              <ActivityIndicator size="small" color={colors.primary} />
              <AppText variant="bodySm" color={colors.primary}>
                Synchronizing local SQLite journal...
              </AppText>
            </View>
          ) : null}

          {lastSyncMessage && !syncError ? (
            <Card
              variant="outlined"
              style={{
                backgroundColor: colors.secondaryContainer,
                borderColor: colors.secondary,
              }}
            >
              <AppText variant="bodySm" color={colors.onSecondaryContainer}>
                {lastSyncMessage}
              </AppText>
            </Card>
          ) : null}

          {syncError ? (
            <Card
              variant="outlined"
              style={{
                backgroundColor: colors.errorContainer,
                borderColor: colors.error,
              }}
            >
              <AppText variant="bodySm" color={colors.onErrorContainer}>
                {syncError}
              </AppText>
            </Card>
          ) : null}

          {connectionResult ? (
            <Card
              variant="outlined"
              style={{
                backgroundColor: connectionResult.ok
                  ? colors.secondaryContainer
                  : colors.errorContainer,
                borderColor: connectionResult.ok
                  ? colors.secondary
                  : colors.error,
              }}
            >
              <AppText
                variant="bodySm"
                color={
                  connectionResult.ok
                    ? colors.onSecondaryContainer
                    : colors.onErrorContainer
                }
              >
                {connectionResult.message}
              </AppText>
            </Card>
          ) : null}
        </View>

        {/* 4. Offline Storage & Logout */}
        <View style={{ gap: spacing.gutterSm }}>
          <AppText
            variant="labelSm"
            color={colors.onSurfaceVariant}
            style={styles.uppercaseHeading}
          >
            Offline storage
          </AppText>

          <Card variant="tinted" style={{ gap: spacing.gutterMd }}>
            <View style={styles.storageTopRow}>
              <AppText variant="titleMd">
                {stats.totalMemories}{" "}
                {stats.totalMemories === 1 ? "memory" : "memories"} in SQLite
              </AppText>
              <AppText variant="monoSm" color={colors.onSurfaceVariant}>
                {stats.syncedMemories} synced · {stats.pendingPhotos} photos
                queued
              </AppText>
            </View>

            <View
              style={[
                styles.storageTrack,
                {
                  backgroundColor: colors.surfaceContainerHighest,
                  borderRadius: radius.full,
                },
              ]}
            >
              {syncedRatio > 0 ? (
                <View
                  style={{
                    width: `${Math.round(syncedRatio * 100)}%`,
                    height: "100%",
                    backgroundColor: colors.secondary,
                  }}
                />
              ) : null}
              {pendingRatio > 0 ? (
                <View
                  style={{
                    width: `${Math.round(pendingRatio * 100)}%`,
                    height: "100%",
                    backgroundColor: colors.primary,
                  }}
                />
              ) : null}
            </View>

            <View
              style={[
                styles.storageFooter,
                {
                  borderTopColor: colors.outlineVariant,
                  paddingTop: spacing.gutterSm,
                },
              ]}
            >
              <AppText
                variant="bodySm"
                color={colors.onSurfaceVariant}
                style={styles.flexText}
              >
                {cacheNotice || "Cached display thumbnails can be cleared safely"}
              </AppText>
              <Button
                variant="text"
                title="Clear cache"
                onPress={() => void handleClearImageCache()}
              />
            </View>
          </Card>

          {isAuthenticated ? (
            <View style={{ gap: spacing.gutterXs, marginTop: spacing.gutterSm }}>
              <Button
                variant="destructive"
                title="Sign out"
                icon="log-out-outline"
                disabled={isSyncing}
                onPress={() => setShowLogoutDialog(true)}
              />
              <AppText
                variant="bodySm"
                color={colors.onSurfaceVariant}
                style={styles.centeredCaption}
              >
                Your offline SQLite journal stays on this device.
              </AppText>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <Dialog
        visible={showLogoutDialog}
        title="Sign out?"
        message="Your memories remain stored offline in SQLite on this device, and you can sign back in anytime to resume cloud sync."
        confirmLabel="Sign out"
        cancelLabel="Cancel"
        destructive
        icon="log-out-outline"
        onConfirm={() => void handleConfirmLogout()}
        onCancel={() => setShowLogoutDialog(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  uppercaseHeading: {
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  accountHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarLarge: {
    width: 56,
    height: 56,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  accountTextWrap: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  authButtonsRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  flexBtn: {
    flex: 1,
  },
  segmentedTrack: {
    flexDirection: "row",
    borderWidth: 1,
  },
  segmentedOption: {
    flex: 1,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  groupedCard: {
    padding: 0,
    overflow: "hidden",
  },
  groupedRow: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  rowTextWrap: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  statusNoticeRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  storageTopRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 8,
    flexWrap: "wrap",
  },
  storageTrack: {
    width: "100%",
    height: 8,
    overflow: "hidden",
    flexDirection: "row",
  },
  storageFooter: {
    borderTopWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  flexText: {
    flex: 1,
  },
  centeredCaption: {
    textAlign: "center",
  },
});
