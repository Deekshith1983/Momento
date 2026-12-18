import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  ReactNode,
} from "react";

import { useAuth } from "./AuthContext";
import { getSyncStats } from "../database/repositories/syncRepository";
import { getPreference, savePreference } from "../services/authTokenStorage";
import {
  checkNetworkConnection,
  subscribeToNetworkChanges,
} from "../services/networkService";
import { getLastSyncTime, synchronizeMemories } from "../services/syncService";

import type { SyncStats, SyncSummary } from "../types/memory";

const AUTO_SYNC_PREF_KEY = "auto_sync_enabled";

const EMPTY_STATS: SyncStats = {
  totalMemories: 0,
  syncedMemories: 0,
  pendingChanges: 0,
  failedChanges: 0,
  pendingPhotos: 0,
};

type SyncContextType = {
  isOnline: boolean;
  isSyncing: boolean;
  autoSyncEnabled: boolean;
  stats: SyncStats;
  lastSyncAt: string | null;
  syncError: string | null;
  lastSyncMessage: string | null;
  syncNow: (manual?: boolean) => Promise<SyncSummary | null>;
  refreshSyncStatus: () => Promise<void>;
  setAutoSyncEnabled: (enabled: boolean) => Promise<void>;
};

const SyncContext = createContext<SyncContextType | undefined>(undefined);

type SyncProviderProps = {
  children: ReactNode;
};

function formatSyncSummary(summary: SyncSummary): string {
  const parts: string[] = [];

  if (summary.pushedCount > 0) {
    parts.push(`${summary.pushedCount} pushed`);
  }

  if (summary.pulledCount > 0) {
    parts.push(`${summary.pulledCount} pulled`);
  }

  if (summary.photosSyncedCount > 0) {
    parts.push(`${summary.photosSyncedCount} photos synced`);
  }

  if (summary.conflictCount > 0) {
    parts.push(`${summary.conflictCount} resolved by newer timestamp`);
  }

  if (summary.failedCount > 0) {
    parts.push(`${summary.failedCount} failed`);
  }

  if (parts.length === 0) {
    return "Everything is up to date.";
  }

  return `Sync complete: ${parts.join(", ")}.`;
}

export function SyncProvider({ children }: SyncProviderProps) {
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const [isOnline, setIsOnline] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [autoSyncEnabled, setAutoSyncState] = useState(true);
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const [stats, setStats] = useState<SyncStats>(EMPTY_STATS);
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncMessage, setLastSyncMessage] = useState<string | null>(null);

  const wasOnlineRef = useRef<boolean | null>(null);
  const startupSyncedRef = useRef(false);

  const refreshSyncStatus = useCallback(async () => {
    try {
      const [nextStats, savedLastSync] = await Promise.all([
        getSyncStats(),
        getLastSyncTime(),
      ]);

      setStats(nextStats);
      setLastSyncAt(savedLastSync);
    } catch (error) {
      console.log("Unable to refresh sync status:", error);
    }
  }, []);

  const syncNow = useCallback(
    async (manual = false): Promise<SyncSummary | null> => {
      if (!isAuthenticated) {
        setSyncError("Log in to synchronize your memories.");
        return null;
      }

      try {
        setIsSyncing(true);
        setSyncError(null);

        const summary = await synchronizeMemories({ manual });

      setLastSyncAt(summary.lastSyncAt);
      setLastSyncMessage(formatSyncSummary(summary));

      if (summary.failedCount > 0) {
        setSyncError(
          `${summary.failedCount} item(s) could not sync. Tap Retry to try again.`,
        );
      }

      await refreshSyncStatus();

      return summary;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Synchronization failed.";
      setSyncError(message);
      await refreshSyncStatus();
      return null;
    } finally {
      setIsSyncing(false);
    }
  }, [isAuthenticated, refreshSyncStatus]);

  const setAutoSyncEnabled = useCallback(async (enabled: boolean) => {
    setAutoSyncState(enabled);
    await savePreference(AUTO_SYNC_PREF_KEY, enabled ? "true" : "false");
  }, []);

  // Load saved auto-sync preference and initial local sync stats.
  useEffect(() => {
    let isMounted = true;

    async function initialize() {
      try {
        const [savedPref, connected] = await Promise.all([
          getPreference(AUTO_SYNC_PREF_KEY),
          checkNetworkConnection(),
        ]);

        if (!isMounted) {
          return;
        }

        if (savedPref === "false") {
          setAutoSyncState(false);
        }

        setIsOnline(connected);
        wasOnlineRef.current = connected;
        await refreshSyncStatus();
      } finally {
        if (isMounted) {
          setPrefsLoaded(true);
        }
      }
    }

    void initialize();

    return () => {
      isMounted = false;
    };
  }, [refreshSyncStatus]);

  // Automatically sync once when the app starts (or after login) if online.
  useEffect(() => {
    if (isAuthLoading || !prefsLoaded) {
      return;
    }

    if (!isAuthenticated) {
      startupSyncedRef.current = false;
      return;
    }

    if (!startupSyncedRef.current && autoSyncEnabled && isOnline) {
      startupSyncedRef.current = true;
      void syncNow();
    }
  }, [
    isAuthLoading,
    prefsLoaded,
    isAuthenticated,
    autoSyncEnabled,
    isOnline,
    syncNow,
  ]);

  // Automatically sync when the internet reconnects.
  useEffect(() => {
    const unsubscribe = subscribeToNetworkChanges((connected) => {
      const previouslyOnline = wasOnlineRef.current;
      wasOnlineRef.current = connected;
      setIsOnline(connected);

      if (
        connected &&
        previouslyOnline === false &&
        isAuthenticated &&
        autoSyncEnabled
      ) {
        void syncNow();
      }
    });

    return unsubscribe;
  }, [isAuthenticated, autoSyncEnabled, syncNow]);

  const value = useMemo<SyncContextType>(
    () => ({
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
    }),
    [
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
    ],
  );

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync() {
  const context = useContext(SyncContext);

  if (!context) {
    throw new Error("useSync must be used inside SyncProvider");
  }

  return context;
}
