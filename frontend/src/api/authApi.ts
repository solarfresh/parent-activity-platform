import { apiClient } from "@/api/client";
import { CodedError } from "@/api/errors";
import { endpoints } from "@/api/endpoints";

/** Login state API (US-056 T01): JWT lives in an HttpOnly cookie
 *  the browser sends automatically; the frontend never reads it. */

export interface AuthUser {
  id: number;
  name: string;
  roles: string[];
}

export async function fetchMe(): Promise<AuthUser | null> {
  try {
    const response = await apiClient.get(endpoints.authMe);
    return response.data as AuthUser;
  } catch (error) {
    if (
      error instanceof CodedError &&
      error.detail?.includes("responded 401")
    ) {
      return null;
    }
    throw error;
  }
}

export async function logout(): Promise<void> {
  await apiClient.post(endpoints.authLogout);
}

export async function googleLogin(
  code: string,
  redirectUri: string,
): Promise<AuthUser> {
  const response = await apiClient.post(endpoints.authGoogle, {
    code,
    redirectUri,
  });
  return response.data as AuthUser;
}
