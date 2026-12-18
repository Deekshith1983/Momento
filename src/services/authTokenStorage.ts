import * as SecureStore from "expo-secure-store";

import type { AuthUser } from "../types/memory";

const AUTH_TOKEN_KEY = "auth_token";
const AUTH_USER_KEY = "auth_user";

export async function saveAuthToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token);
}

export async function getAuthToken(): Promise<string | null> {
  return SecureStore.getItemAsync(AUTH_TOKEN_KEY);
}

export async function removeAuthToken(): Promise<void> {
  await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
}

export async function saveAuthUser(user: AuthUser): Promise<void> {
  await SecureStore.setItemAsync(AUTH_USER_KEY, JSON.stringify(user));
}

export async function getAuthUser(): Promise<AuthUser | null> {
  const raw = await SecureStore.getItemAsync(AUTH_USER_KEY);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export async function removeAuthUser(): Promise<void> {
  await SecureStore.deleteItemAsync(AUTH_USER_KEY);
}

export async function savePreference(
  key: string,
  value: string,
): Promise<void> {
  await SecureStore.setItemAsync(`pref_${key}`, value);
}

export async function getPreference(key: string): Promise<string | null> {
  return SecureStore.getItemAsync(`pref_${key}`);
}
