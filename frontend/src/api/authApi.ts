import { apiClient } from "@/api/client";

/** Login state API (US-056 T01): JWT lives in an HttpOnly cookie
 *  the browser sends automatically; the frontend never reads it. */

export interface AuthUser {
  id: number;
  name: string;
  roles: string[];
}

export async function fetchMe(): Promise<AuthUser | null> {
  try {
    const response = await apiClient.get("/api/v1/auth/me");
    return response.data as AuthUser;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("401")) return null;
    throw error;
  }
}

export async function logout(): Promise<void> {
  await apiClient.post("/api/v1/auth/logout");
}
