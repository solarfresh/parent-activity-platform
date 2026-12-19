import axios, { AxiosError } from "axios";

import { CodedError } from "@/api/errors";

/**
 * Shared axios instance (toast T04, decided 2026-12-19): one
 * place for request defaults (timeout) and, through the response
 * interceptor, for turning transport failures into coded errors
 * from the registry in errors.ts. Callers keep throwing
 * CodedError with the same codes as the fetch implementation it
 * replaces; the registry table itself is unchanged.
 *
 * Member login will attach its token here (request interceptor)
 * when EPIC-07 lands; today the three reads are public and no
 * credential rides in the browser.
 */
export const apiClient = axios.create({
  timeout: 15000,
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (error instanceof AxiosError) {
      const path = error.config?.url ?? "request";
      if (error.response) {
        throw new CodedError(
          "api.http",
          `${path} responded ${error.response.status}`,
        );
      }
      // No response: network failure or timeout.
      throw new CodedError("api.network", `request failed: ${path}`);
    }
    throw error;
  },
);
