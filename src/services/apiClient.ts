import { getAuthToken } from "./authTokenStorage";

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL;

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

type UnauthorizedHandler = () => void | Promise<void>;

let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  unauthorizedHandler = handler;
}

type ApiRequestOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  requiresAuth?: boolean;
};

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error("EXPO_PUBLIC_API_URL is not configured.");
  }

  const { method = "GET", body, requiresAuth = true } = options;

  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };

  if (requiresAuth) {
    const token = await getAuthToken();

    if (!token) {
      throw new Error("Authentication token not found. Please log in.");
    }

    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error(
      `Unable to reach the server (${API_BASE_URL}). Check your Wi-Fi, backend server, and API URL.`,
    );
  }

  const responseData = await response.json().catch(() => null);

  if (!response.ok) {
    const message = responseData?.message || "The server request failed.";

    if (response.status === 401 && requiresAuth && unauthorizedHandler) {
      await unauthorizedHandler();
    }

    throw new ApiError(message, response.status, responseData);
  }

  return responseData as T;
}
