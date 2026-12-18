import { apiRequest } from "./apiClient";

export type ApiHealthResponse = {
  success: boolean;
  message: string;
  database: "connected" | "disconnected";
};

export async function checkApiHealth(): Promise<ApiHealthResponse> {
  return apiRequest<ApiHealthResponse>("/health", {
    method: "GET",
    requiresAuth: false,
  });
}
