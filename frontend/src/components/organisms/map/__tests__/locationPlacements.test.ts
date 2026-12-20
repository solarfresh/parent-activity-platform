import { describe, expect, it } from "vitest";

import {
  describeLocation,
  isUnderConstruction,
  placementFor,
} from "@/components/organisms/map/locationPlacements";
import type { LocationSummary } from "@/interfaces/map";
import { locationIds } from "@/vocabularyIds";

function location(id: string, name: string): LocationSummary {
  return {
    id,
    name,
    worldId: "00000000-0000-5000-8000-000000000002",
    sortOrder: 1,
    publishedSituationCount: 1,
  };
}

describe("town map placements", () => {
  it("places home and park on the town scene with dedicated markers by UUID", () => {
    expect(placementFor(location(locationIds.home, "家"), 0).marker).toBe(
      "home",
    );
    expect(placementFor(location(locationIds.park, "公園"), 1).marker).toBe(
      "park",
    );
    expect(placementFor(location(locationIds.home, "家"), 0).x).toBeLessThan(
      placementFor(location(locationIds.park, "公園"), 1).x,
    );
  });

  it("keeps the dedicated placement when a place is renamed", () => {
    expect(
      placementFor(location(locationIds.home, "小兔子的家"), 0).marker,
    ).toBe("home");
    expect(
      placementFor(location(locationIds.park, "草莓公園"), 1).marker,
    ).toBe("park");
  });

  it("keeps an unknown place visible with the generic marker", () => {
    const placement = placementFor(
      location("00000000-0000-5000-8000-000000000099", "學校"),
      2,
    );
    expect(placement.marker).toBe("generic");
    expect(placement.x).toBeGreaterThan(0);
    expect(placement.x).toBeLessThan(1);
    expect(placement.y).toBeGreaterThan(0);
    expect(placement.y).toBeLessThan(1);
  });

  it("does not share a placement with a same-named unknown place", () => {
    const placement = placementFor(
      location("00000000-0000-5000-8000-000000000098", "家"),
      2,
    );
    expect(placement.marker).toBe("generic");
  });

  it("describes a place by name only for voice preview", () => {
    expect(describeLocation(location(locationIds.park, "公園"))).toBe("公園");
  });

  it("places the school with its dedicated marker by UUID", () => {
    expect(placementFor(location(locationIds.school, "學校"), 2).marker).toBe(
      "school",
    );
  });

  it("treats any place with no published situation as under construction", () => {
    const school = { ...location(locationIds.school, "學校"), publishedSituationCount: 0 };
    const forest = { ...location("00000000-0000-5000-8000-000000000097", "森林"), publishedSituationCount: 0 };
    expect(isUnderConstruction(school)).toBe(true);
    expect(isUnderConstruction(forest)).toBe(true);
    expect(describeLocation(school)).toBe("學校，建設中");
    expect(describeLocation(forest)).toBe("森林，建設中");
    expect(isUnderConstruction(location(locationIds.home, "家"))).toBe(false);
  });
});
