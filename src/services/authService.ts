import { apiRequest } from "./apiClient";

import type { AuthUser } from "../types/memory";

export type AuthResponse = {
  success: boolean;
  message: string;
  token: string;
  user: AuthUser;
};

export type MeResponse = {
  success: boolean;
  user: AuthUser;
};

export async function loginUser(
  email: string,
  password: string,
): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/auth/login", {
    method: "POST",
    requiresAuth: false,
    body: {
      email: email.trim(),
      password,
    },
  });
}

export async function registerUser(
  name: string,
  email: string,
  password: string,
): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/auth/register", {
    method: "POST",
    requiresAuth: false,
    body: {
      name: name.trim(),
      email: email.trim(),
      password,
    },
  });
}

export async function fetchCurrentUser(): Promise<MeResponse> {
  return apiRequest<MeResponse>("/auth/me", {
    method: "GET",
    requiresAuth: true,
  });
}
