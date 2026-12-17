import { afterEach, describe, expect, it, vi } from "vitest";

import { getLocationEpisodes, getLocations } from "@/api/locationApi";

function jsonResponse(payload: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    json: () => Promise.resolve(payload),
  } as Response;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("location API list envelope", () => {
  it("unwraps results for locations and location episodes", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ version: null, count: 1, results: [{ id: "loc-1" }] }),
      )
      .mockResolvedValueOnce(
        jsonResponse({ version: null, count: 1, results: [{ id: "ep-1" }] }),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(getLocations()).resolves.toEqual([{ id: "loc-1" }]);
    await expect(getLocationEpisodes("loc-1")).resolves.toEqual([
      { id: "ep-1" },
    ]);
    expect(fetchMock).toHaveBeenNthCalledWith(1, "/api/v1/locations");
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/v1/locations/loc-1/episodes",
    );
  });

  it("rejects a payload without a results array instead of empty", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse([{ id: "loc-1" }])),
    );
    await expect(getLocations()).rejects.toThrow("格式不正確");
  });

  it("rejects on a non-ok response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({}, false, 404)),
    );
    await expect(getLocationEpisodes("missing")).rejects.toThrow("404");
  });
});
