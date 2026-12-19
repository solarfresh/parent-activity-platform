import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CodedError } from "@/api/errors";
import { getLocationEpisodes, getLocations } from "@/api/locationApi";

function jsonResponse(payload: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    json: () => Promise.resolve(payload),
  } as Response;
}

const location = {
  id: "loc-1",
  name: "家",
  worldId: "world-1",
  learningGoal: "注音二拼",
  sortOrder: 1,
};

const episode = {
  id: "ep-1",
  title: "蛋塔奶酪",
  status: "published",
  locationId: "loc-1",
  revision: 1,
  formatVersion: "1",
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("location API list envelope", () => {
  it("unwraps results for locations and location episodes", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ version: null, count: 1, results: [location] }),
      )
      .mockResolvedValueOnce(
        jsonResponse({ version: null, count: 1, results: [episode] }),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(getLocations()).resolves.toEqual([location]);
    await expect(getLocationEpisodes("loc-1")).resolves.toEqual([episode]);
    expect(fetchMock).toHaveBeenNthCalledWith(1, "/api/v1/locations");
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/v1/locations/loc-1/episodes",
    );
  });

  it("rejects a payload without a results array instead of empty", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse([location])),
    );
    await expect(getLocations()).rejects.toThrow("格式不正確");
  });

  it("rejects on a non-ok response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({}, false, 404)),
    );
    const error = (await getLocationEpisodes("missing").catch((e) => e)) as CodedError;
    expect(error).toBeInstanceOf(CodedError);
    expect(error.code).toBe("api.http");
    expect(error.detail).toContain("404");
    expect(error.message).not.toContain("404");
  });
});

describe("location API required-field shape checks (T04b)", () => {
  it("rejects a location missing a required camelCase field, naming it", async () => {
    const { learningGoal: _dropped, ...missing } = location;
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          jsonResponse({ version: null, count: 1, results: [missing] }),
        ),
    );
    const error = (await getLocations().catch((e) => e)) as CodedError;
    expect(error.code).toBe("api.invalid-shape");
    expect(error.detail).toContain("learningGoal");
  });

  it("rejects a location whose required field has the wrong type", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({
          version: null,
          count: 1,
          results: [{ ...location, sortOrder: "1" }],
        }),
      ),
    );
    const error = (await getLocations().catch((e) => e)) as CodedError;
    expect(error.code).toBe("api.invalid-shape");
    expect(error.detail).toContain("sortOrder");
  });

  it("rejects an episode summary still using snake_case keys", async () => {
    const snake = {
      id: "ep-1",
      title: "蛋塔奶酪",
      status: "published",
      location_id: "loc-1",
      revision: 1,
      format_version: "1",
    };
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          jsonResponse({ version: null, count: 1, results: [snake] }),
        ),
    );
    const error = (await getLocationEpisodes("loc-1").catch((e) => e)) as CodedError;
    expect(error.code).toBe("api.invalid-shape");
    expect(error.detail).toContain("locationId");
  });

  it("rejects a non-object summary item", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          jsonResponse({ version: null, count: 1, results: ["loc-1"] }),
        ),
    );
    await expect(getLocations()).rejects.toThrow("格式不正確");
  });
});
