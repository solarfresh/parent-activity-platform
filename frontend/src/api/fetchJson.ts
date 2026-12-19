import { apiClient } from "@/api/client";
import { CodedError } from "@/api/errors";

/**
 * Shared JSON GET (toast T01, axios since T04): network and
 * non-2xx failures become coded errors in the client interceptor;
 * a non-JSON body (proxy error page, truncated response) arrives
 * from axios as a raw string and rejects here as
 * api.invalid-json instead of leaking an English parse error to
 * parents. Every endpoint returns a JSON object or list envelope,
 * so a string body is never a valid payload.
 */
export async function fetchJson(path: string): Promise<unknown> {
  const response = await apiClient.get(path);
  if (typeof response.data === "string") {
    throw new CodedError("api.invalid-json", `${path} returned non-JSON`);
  }
  return response.data;
}
