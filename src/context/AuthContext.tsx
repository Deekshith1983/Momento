import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from "react";

import { setUnauthorizedHandler } from "../services/apiClient";
import {
  fetchCurrentUser,
  loginUser,
  registerUser,
} from "../services/authService";
import {
  getAuthToken,
  getAuthUser,
  removeAuthToken,
  removeAuthUser,
  saveAuthToken,
  saveAuthUser,
} from "../services/authTokenStorage";
import { checkNetworkConnection } from "../services/networkService";
import {
  deleteSyncMetadata,
  getSyncMetadata,
  setSyncMetadata,
} from "../database/repositories/syncRepository";

import type { AuthUser } from "../types/memory";

const LAST_USER_ID_KEY = "last_sync_user_id";
const LAST_SYNC_AT_KEY = "last_sync_at";

type AuthContextType = {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  authNotice: string | null;
  clearAuthNotice: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

type AuthProviderProps = {
  children: ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const clearSession = useCallback(async (notice?: string) => {
    await Promise.all([removeAuthToken(), removeAuthUser()]);
    setToken(null);
    setUser(null);
    setAuthNotice(notice ?? null);
  }, []);

  // Register global 401 handler so expired or invalid tokens log out cleanly.
  useEffect(() => {
    setUnauthorizedHandler(async () => {
      await clearSession("Your session expired. Please log in again to sync.");
    });

    return () => {
      setUnauthorizedHandler(null);
    };
  }, [clearSession]);

  // Restore saved session on app start.
  useEffect(() => {
    let isMounted = true;

    async function restoreSession() {
      try {
        const [savedToken, savedUser] = await Promise.all([
          getAuthToken(),
          getAuthUser(),
        ]);

        if (!isMounted) {
          return;
        }

        if (!savedToken) {
          setIsLoading(false);
          return;
        }

        setToken(savedToken);
        setUser(savedUser);

        // Verify token when online; offline sessions stay active locally.
        const isOnline = await checkNetworkConnection();

        if (isOnline) {
          try {
            const me = await fetchCurrentUser();

            if (isMounted) {
              setUser(me.user);
              await saveAuthUser(me.user);
            }
          } catch {
            // 401 is handled by the unauthorized handler; network errors stay offline.
          }
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const persistSession = useCallback(
    async (nextToken: string, nextUser: AuthUser) => {
      const previousUserId = await getSyncMetadata(LAST_USER_ID_KEY);

      // Reset sync watermark if a different account logs in on this device.
      if (previousUserId && previousUserId !== nextUser.id) {
        await deleteSyncMetadata(LAST_SYNC_AT_KEY);
      }

      await setSyncMetadata(LAST_USER_ID_KEY, nextUser.id);
      await Promise.all([saveAuthToken(nextToken), saveAuthUser(nextUser)]);

      setToken(nextToken);
      setUser(nextUser);
      setAuthNotice(null);
    },
    [],
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const response = await loginUser(email, password);
      await persistSession(response.token, response.user);
    },
    [persistSession],
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const response = await registerUser(name, email, password);
      await persistSession(response.token, response.user);
    },
    [persistSession],
  );

  const logout = useCallback(async () => {
    await clearSession();
  }, [clearSession]);

  const clearAuthNotice = useCallback(() => {
    setAuthNotice(null);
  }, []);

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      token,
      isLoading,
      isAuthenticated: Boolean(token && user),
      authNotice,
      clearAuthNotice,
      login,
      register,
      logout,
    }),
    [
      user,
      token,
      isLoading,
      authNotice,
      clearAuthNotice,
      login,
      register,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
