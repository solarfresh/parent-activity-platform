import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";

import { apiClient } from "@/api/client";
import { CodedError } from "@/api/errors";
import { getLocationSituations, getLocations } from "@/api/locationApi";

// Toast T04: transport is axios; stub its adapter instead of
// global fetch. Recorded urls assert the request paths.
const originalAdapter = apiClient.defaults.adapter;
const requestedUrls: string[] = [];

function stubAdapter(
  handler: (config: InternalAxiosRequestConfig) => Promise<AxiosResponse>,
): void {
  apiClient.defaults.adapter = (config) => {
    requestedUrls.push(config.url ?? "");
    return handler(config);
  };
}

function jsonResponse(payload: unknown, status = 200) {
  return (config: InternalAxiosRequestConfig): Promise<AxiosResponse> =>
    status >= 200 && status < 300
      ? Promise.resolve({ data: payload, status, statusText: "", headers: {}, config })
      : Promise.reject(
          new AxiosError(`Request failed with status code ${status}`, "ERR_BAD_RESPONSE", config, null, {
            data: payload,
            status,
            statusText: "",
            headers: {},
            config,
          }),
        );
}

const location = {
  id: "loc-1",
  name: "家",
  worldId: "world-1",
  sortOrder: 1,
  publishedSituationCount: 1,
};

const situation = {
  id: "ep-1",
  name: "想做點心給媽媽",
  learningGoal: "注音二拼",
  title: "蛋塔奶酪",
  status: "published",
  locationId: "loc-1",
  revision: 1,
  formatVersion: "1",
  senderId: null,
  representativePropId: null,
  invitationText: "",
};

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter;
  requestedUrls.length = 0;
  vi.restoreAllMocks();
});

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("location API list envelope", () => {
  it("unwraps results for locations and location situations", async () => {
    const queue = [
      jsonResponse({ version: null, count: 1, results: [location] }),
      jsonResponse({ version: null, count: 1, results: [situation] }),
    ];
    stubAdapter((config) => queue.shift()!(config));

    await expect(getLocations()).resolves.toEqual([location]);
    await expect(getLocationSituations("loc-1")).resolves.toEqual([situation]);
    expect(requestedUrls).toEqual([
      "/api/v1/locations",
      "/api/v1/locations/loc-1/situations",
    ]);
  });

  it("rejects a payload without a results array instead of empty", async () => {
    stubAdapter(jsonResponse([location]));
    await expect(getLocations()).rejects.toThrow("格式不正確");
  });

  it("rejects on a non-ok response", async () => {
    stubAdapter(jsonResponse({}, 404));
    const error = (await getLocationSituations("missing").catch((e) => e)) as CodedError;
    expect(error).toBeInstanceOf(CodedError);
    expect(error.code).toBe("api.http");
    expect(error.detail).toContain("404");
    expect(error.message).not.toContain("404");
  });
});

describe("location API required-field shape checks (T04b)", () => {
  it("rejects a location missing a required camelCase field, naming it", async () => {
    const { worldId: _dropped, ...missing } = location;
    stubAdapter(jsonResponse({ version: null, count: 1, results: [missing] }));
    const error = (await getLocations().catch((e) => e)) as CodedError;
    expect(error.code).toBe("api.invalid-shape");
    expect(error.detail).toContain("worldId");
  });

  it("rejects a location whose required field has the wrong type", async () => {
    stubAdapter(
      jsonResponse({
        version: null,
        count: 1,
        results: [{ ...location, sortOrder: "1" }],
      }),
    );
    const error = (await getLocations().catch((e) => e)) as CodedError;
    expect(error.code).toBe("api.invalid-shape");
    expect(error.detail).toContain("sortOrder");
  });

  it("rejects a situation summary still using snake_case keys", async () => {
    const snake = {
      id: "ep-1",
      name: "想做點心給媽媽",
      learningGoal: "注音二拼",
      title: "蛋塔奶酪",
      status: "published",
      location_id: "loc-1",
      revision: 1,
      format_version: "1",
    };
    stubAdapter(jsonResponse({ version: null, count: 1, results: [snake] }));
    const error = (await getLocationSituations("loc-1").catch((e) => e)) as CodedError;
    expect(error.code).toBe("api.invalid-shape");
    expect(error.detail).toContain("locationId");
  });

  it("accepts invitation-card ids and rejects a numeric senderId", async () => {
    const withCard = {
      ...situation,
      senderId: "char-1",
      representativePropId: "prop-1",
      invitationText: "來幫我做點心，好嗎？",
    };
    stubAdapter(jsonResponse({ version: null, count: 1, results: [withCard] }));
    await expect(getLocationSituations("loc-1")).resolves.toEqual([withCard]);

    stubAdapter(
      jsonResponse({
        version: null,
        count: 1,
        results: [{ ...situation, senderId: 42 }],
      }),
    );
    const error = (await getLocationSituations("loc-1").catch((e) => e)) as CodedError;
    expect(error.code).toBe("api.invalid-shape");
    expect(error.detail).toContain("senderId");
  });

  it("rejects a non-object summary item", async () => {
    stubAdapter(jsonResponse({ version: null, count: 1, results: ["loc-1"] }));
    await expect(getLocations()).rejects.toThrow("格式不正確");
  });
});
