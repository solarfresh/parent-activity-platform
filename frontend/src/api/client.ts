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
 * Login state rides in an HttpOnly cookie the browser sends
 * automatically (US-052); a non-JSON body rejects here as
 * api.invalid-json instead of leaking a parse error to parents.
 */
export const apiClient = axios.create({
  timeout: 15000,
});

apiClient.interceptors.response.use(
  (response) => {
    if (typeof response.data === "string" && response.data !== "") {
      throw new CodedError(
        "api.invalid-json",
        `${response.config.url ?? "request"} returned non-JSON`,
      );
    }
    return response;
  },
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
