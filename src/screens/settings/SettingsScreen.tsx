import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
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
import { Ionicons } from "@expo/vector-icons";

import ScreenContainer from "../../components/common/ScreenContainer";
import AppText from "../../components/common/AppText";
import AppCard from "../../components/common/AppCard";
import AppButton from "../../components/common/AppButton";
import AppDialog from "../../components/common/AppDialog";

import { useAuth } from "../../context/AuthContext";
import { useSync } from "../../context/SyncContext";
import { useTheme } from "../../context/ThemeContext";
import { API_BASE_URL } from "../../services/apiClient";
import { checkApiHealth } from "../../services/apiHealthService";
import type {
  MainTabParamList,
  RootStackParamList,
} from "../../navigation/navigationTypes";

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
  const { mode, theme, toggleTheme } = useTheme();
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

  async function handleConfirmLogout() {
    setShowLogoutDialog(false);
    await logout();
  }

  return (
    <ScreenContainer edges={["top", "left", "right"]} style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.headerBlock}>
          <AppText variant="headlineMedium">Settings</AppText>
          <AppText variant="bodyMedium" color={theme.onSurfaceVariant}>
            Manage your account, sync, and appearance.
          </AppText>
        </View>

        {/* ACCOUNT */}
        <AppCard style={styles.card}>
          <View style={styles.cardTitleRow}>
            <Ionicons
              name="person-circle-outline"
              size={22}
              color={theme.primary}
            />
            <AppText variant="titleMedium">Account</AppText>
          </View>

          {authNotice ? (
            <View
              style={[
                styles.noticeBox,
                {
                  backgroundColor: theme.errorContainer,
                  borderColor: theme.error,
                },
              ]}
            >
              <AppText variant="caption" color={theme.onErrorContainer}>
                {authNotice}
              </AppText>
            </View>
          ) : null}

          {isAuthenticated && user ? (
            <>
              <View style={styles.row}>
                <AppText color={theme.onSurfaceVariant}>Name</AppText>
                <AppText variant="labelLarge">{user.name}</AppText>
              </View>

              <View style={styles.row}>
                <AppText color={theme.onSurfaceVariant}>Email</AppText>
                <AppText variant="bodyMedium">{user.email}</AppText>
              </View>

              <AppButton
                title="Log Out"
                variant="danger"
                icon="log-out-outline"
                onPress={() => setShowLogoutDialog(true)}
                disabled={isSyncing}
                style={styles.button}
              />
            </>
          ) : (
            <>
              <AppText variant="bodyMedium" color={theme.onSurfaceVariant}>
                You are currently using Memory Map offline. Log in or create an
                account to back up and synchronize your memories.
              </AppText>

              <AppButton
                title="Log In"
                icon="log-in-outline"
                onPress={() => navigation.navigate("Login")}
                style={styles.button}
              />

              <AppButton
                title="Create Account"
                variant="tonal"
                icon="person-add-outline"
                onPress={() => navigation.navigate("Register")}
                style={styles.button}
              />
            </>
          )}
        </AppCard>

        {/* SYNCHRONIZATION */}
        <AppCard style={styles.card}>
          <View style={styles.cardTitleRow}>
            <Ionicons name="sync-outline" size={22} color={theme.primary} />
            <AppText variant="titleMedium">Synchronization</AppText>
          </View>

          <View style={styles.row}>
            <AppText color={theme.onSurfaceVariant}>Connection</AppText>
            <AppText
              variant="labelLarge"
              color={isOnline ? theme.success : theme.error}
            >
              {isOnline ? "Online" : "Offline"}
            </AppText>
          </View>

          <View style={styles.row}>
            <AppText color={theme.onSurfaceVariant}>Last synced</AppText>
            <AppText variant="caption" color={theme.onSurface}>
              {formatSyncTimestamp(lastSyncAt)}
            </AppText>
          </View>

          <View style={styles.row}>
            <AppText color={theme.onSurfaceVariant}>Saved memories</AppText>
            <AppText variant="bodyMedium">
              {stats.syncedMemories} / {stats.totalMemories} synced
            </AppText>
          </View>

          <View style={styles.row}>
            <AppText color={theme.onSurfaceVariant}>
              Pending memory changes
            </AppText>
            <AppText
              variant="labelLarge"
              color={
                stats.pendingChanges > 0
                  ? theme.primary
                  : theme.onSurfaceVariant
              }
            >
              {stats.pendingChanges}
            </AppText>
          </View>

          <View style={styles.row}>
            <AppText color={theme.onSurfaceVariant}>
              Pending photo changes
            </AppText>
            <AppText
              variant="labelLarge"
              color={
                stats.pendingPhotos > 0 ? theme.primary : theme.onSurfaceVariant
              }
            >
              {stats.pendingPhotos}
            </AppText>
          </View>

          {stats.failedChanges > 0 ? (
            <View style={styles.row}>
              <AppText color={theme.error}>Failed operations</AppText>
              <AppText variant="labelLarge" color={theme.error}>
                {stats.failedChanges}
              </AppText>
            </View>
          ) : null}

          <View style={styles.switchRow}>
            <View style={styles.switchLabel}>
              <AppText variant="bodyMedium">Auto-Sync When Online</AppText>
              <AppText variant="caption" color={theme.onSurfaceVariant}>
                Sync automatically on startup and reconnect.
              </AppText>
            </View>

            <Switch
              value={autoSyncEnabled}
              onValueChange={(value) => void setAutoSyncEnabled(value)}
              trackColor={{
                false: theme.surfaceContainerHigh,
                true: theme.primary,
              }}
              thumbColor={
                autoSyncEnabled ? theme.onPrimary : theme.onSurfaceVariant
              }
            />
          </View>

          {isSyncing ? (
            <View style={styles.syncingRow}>
              <ActivityIndicator size="small" color={theme.primary} />
              <AppText color={theme.primary}>Synchronizing...</AppText>
            </View>
          ) : null}

          {lastSyncMessage && !syncError ? (
            <View
              style={[
                styles.noticeBox,
                {
                  backgroundColor: theme.successContainer,
                  borderColor: theme.success,
                },
              ]}
            >
              <AppText variant="caption" color={theme.onSuccessContainer}>
                {lastSyncMessage}
              </AppText>
            </View>
          ) : null}

          {syncError ? (
            <View
              style={[
                styles.noticeBox,
                {
                  backgroundColor: theme.errorContainer,
                  borderColor: theme.error,
                },
              ]}
            >
              <AppText variant="caption" color={theme.onErrorContainer}>
                {syncError}
              </AppText>
            </View>
          ) : null}

          <AppButton
            title={
              isSyncing
                ? "Syncing..."
                : stats.failedChanges > 0
                  ? "Retry Failed Operations"
                  : "Sync Now"
            }
            icon="cloud-upload-outline"
            onPress={() => void syncNow(true)}
            disabled={isSyncing || !isAuthenticated}
            style={styles.button}
          />

          <View style={styles.row}>
            <AppText color={theme.onSurfaceVariant}>Server URL</AppText>
            <AppText variant="caption" color={theme.onSurfaceVariant}>
              {API_BASE_URL || "Not configured"}
            </AppText>
          </View>

          {connectionResult ? (
            <AppText
              variant="caption"
              color={connectionResult.ok ? theme.success : theme.error}
            >
              {connectionResult.message}
            </AppText>
          ) : null}

          <AppButton
            title={
              isTestingConnection
                ? "Testing Connection..."
                : "Test Server Connection"
            }
            variant="outlined"
            icon="pulse-outline"
            onPress={() => void handleTestConnection()}
            disabled={isTestingConnection}
            style={styles.button}
          />
        </AppCard>

        {/* APPEARANCE */}
        <AppCard style={styles.card}>
          <View style={styles.cardTitleRow}>
            <Ionicons
              name="color-palette-outline"
              size={22}
              color={theme.primary}
            />
            <AppText variant="titleMedium">Appearance</AppText>
          </View>

          <View style={styles.row}>
            <AppText color={theme.onSurfaceVariant}>Current theme</AppText>
            <AppText variant="labelLarge">
              {mode === "light" ? "Light" : "Dark"}
            </AppText>
          </View>

          <AppButton
            title={
              mode === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"
            }
            variant="tonal"
            icon={mode === "light" ? "moon-outline" : "sunny-outline"}
            onPress={toggleTheme}
            style={styles.button}
          />
        </AppCard>
      </ScrollView>

      <AppDialog
        visible={showLogoutDialog}
        title="Log out?"
        message="Your locally saved memories remain safe on this device. You can log back in anytime to sync."
        confirmLabel="Log Out"
        destructive
        onConfirm={() => void handleConfirmLogout()}
        onCancel={() => setShowLogoutDialog(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: 0,
    paddingTop: 0,
  },
  content: {
    padding: 16,
    paddingBottom: 28,
    gap: 16,
  },
  headerBlock: {
    gap: 4,
  },
  card: {
    gap: 12,
  },
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    minHeight: 48,
    marginTop: 4,
  },
  switchLabel: {
    flex: 1,
    gap: 2,
  },
  syncingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  noticeBox: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  button: {
    marginTop: 2,
  },
});
