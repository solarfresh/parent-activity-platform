import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/api/client";
import { CodedError, ERROR_REGISTRY } from "@/api/errors";
import { endpoints } from "@/api/endpoints";
import { fetchJson } from "@/api/fetchJson";

// Toast T01/T04: the three transport failures resolve to registry
// messages through the axios interceptor; technical detail stays
// off the parent message. The adapter is stubbed so no network
// runs.
const originalAdapter = apiClient.defaults.adapter;

function respond(
  data: unknown,
  status = 200,
): (config: InternalAxiosRequestConfig) => Promise<AxiosResponse> {
  return (config) =>
    Promise.resolve({ data, status, statusText: "", headers: {}, config });
}

function failHttp(
  status: number,
): (config: InternalAxiosRequestConfig) => Promise<AxiosResponse> {
  return (config) =>
    Promise.reject(
      new AxiosError(`Request failed with status code ${status}`, "ERR_BAD_RESPONSE", config, null, {
        data: {},
        status,
        statusText: "",
        headers: {},
        config,
      }),
    );
}

describe("fetchJson coded errors (toast T01/T04)", () => {
  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
    vi.restoreAllMocks();
  });

  it("network failure rejects as api.network with registry message", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    apiClient.defaults.adapter = (config) =>
      Promise.reject(new AxiosError("Network Error", "ERR_NETWORK", config, {}));
    const error = (await fetchJson(endpoints.locations).catch((e) => e)) as CodedError;
    expect(error).toBeInstanceOf(CodedError);
    expect(error.code).toBe("api.network");
    expect(error.message).toBe(ERROR_REGISTRY["api.network"].message);
    expect(error.retryable).toBe(true);
  });

  it("non-2xx rejects as api.http, status in detail not message", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    apiClient.defaults.adapter = failHttp(503);
    const error = (await fetchJson(endpoints.locations).catch((e) => e)) as CodedError;
    expect(error.code).toBe("api.http");
    expect(error.message).toBe(ERROR_REGISTRY["api.http"].message);
    expect(error.message).not.toContain("503");
    expect(error.detail).toContain("503");
  });

  it("non-JSON body rejects as api.invalid-json, no English parse error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    apiClient.defaults.adapter = respond("<html>proxy error</html>");
    const error = (await fetchJson(endpoints.locations).catch((e) => e)) as CodedError;
    expect(error.code).toBe("api.invalid-json");
    expect(error.message).toBe(ERROR_REGISTRY["api.invalid-json"].message);
  });

  it("registry rows carry message, severity, and retryable", () => {
    for (const entry of Object.values(ERROR_REGISTRY)) {
      expect(entry.message.length).toBeGreaterThan(0);
      expect(["error", "warning", "info"]).toContain(entry.severity);
      expect(typeof entry.retryable).toBe("boolean");
    }
    expect(ERROR_REGISTRY["script.invalid"].retryable).toBe(false);
  });
});
