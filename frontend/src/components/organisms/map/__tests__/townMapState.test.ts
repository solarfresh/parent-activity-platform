import { describe, expect, it } from "vitest";

import { townMapViewState } from "@/components/organisms/map/townMapState";
import type { LocationSummary } from "@/interfaces/map";

function location(id: string, name: string): LocationSummary {
  return {
    id,
    name,
    worldId: "00000000-0000-5000-8000-000000000002",
    sortOrder: 1,
    publishedSituationCount: 1,
  };
}

const home = location("00000000-0000-5000-8000-000000000010", "家");
const school = location("00000000-0000-5000-8000-000000000011", "學校");

describe("town map view state", () => {
  it("shows the empty state when the locations list is empty", () => {
    expect(townMapViewState([], null)).toBe("empty");
  });

  it("shows the map when locations exist", () => {
    expect(townMapViewState([home], null)).toBe("map");
  });

  it("shows the map after a retry returns locations", () => {
    expect(townMapViewState([], null)).toBe("empty");
    expect(townMapViewState([home], null)).toBe("map");
  });

  it("treats only under-construction places as non-empty", () => {
    expect(townMapViewState([school], null)).toBe("map");
  });

  it("shows loading before the first result arrives", () => {
    expect(townMapViewState(undefined, null)).toBe("loading");
  });

  it("shows the error state when loading fails with no locations", () => {
    expect(townMapViewState(undefined, "地圖載入失敗")).toBe("error");
  });

  it("keeps the map when a background refetch fails", () => {
    expect(townMapViewState([home], "地圖載入失敗")).toBe("map");
  });

  it("keeps the empty state when an empty list also carries an error", () => {
    expect(townMapViewState([], "地圖載入失敗")).toBe("empty");
  });
});
