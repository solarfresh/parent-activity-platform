import { describe, expect, it } from "vitest";

import { buildingFor } from "@/components/organisms/map/buildings/buildingPictures";
import GenericBuilding from "@/components/organisms/map/buildings/GenericBuilding.vue";
import HomeBuilding from "@/components/organisms/map/buildings/HomeBuilding.vue";
import ParkBuilding from "@/components/organisms/map/buildings/ParkBuilding.vue";
import SchoolBuilding from "@/components/organisms/map/buildings/SchoolBuilding.vue";
import {
  describeLocation,
  isUnderConstruction,
  placementFor,
  underConstructionLine,
} from "@/components/organisms/map/locationPlacements";
import type { LocationSummary } from "@/interfaces/map";
import { locationIds } from "@/constants/locationIds";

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
  it("places home left of park and school between them", () => {
    expect(placementFor(location(locationIds.home, "家"), 0).x).toBeLessThan(
      placementFor(location(locationIds.school, "學校"), 2).x,
    );
    expect(placementFor(location(locationIds.school, "學校"), 2).x).toBeLessThan(
      placementFor(location(locationIds.park, "公園"), 1).x,
    );
  });

  it("resolves dedicated buildings by UUID, generic for unknown", () => {
    expect(buildingFor(locationIds.home)).toBe(HomeBuilding);
    expect(buildingFor(locationIds.park)).toBe(ParkBuilding);
    expect(buildingFor(locationIds.school)).toBe(SchoolBuilding);
    expect(buildingFor("00000000-0000-5000-8000-000000000099")).toBe(
      GenericBuilding,
    );
  });


  it("keeps an unknown place visible in a fallback slot", () => {
    const placement = placementFor(
      location("00000000-0000-5000-8000-000000000099", "學校"),
      2,
    );
    expect(placement.x).toBeGreaterThan(0);
    expect(placement.x).toBeLessThan(1);
    expect(placement.y).toBeGreaterThan(0);
    expect(placement.y).toBeLessThan(1);
  });


  it("describes a place by name only for voice preview", () => {
    expect(describeLocation(location(locationIds.park, "公園"))).toBe("公園");
  });


  it("treats a place with no published situation as under construction, unless it has a reception scene", () => {
    const school = { ...location(locationIds.school, "學校"), publishedSituationCount: 0 };
    const forest = { ...location("00000000-0000-5000-8000-000000000097", "森林"), publishedSituationCount: 0 };
    // School has the mailbox reception scene (US-066): enterable
    // even with an empty mailbox.
    expect(isUnderConstruction(school)).toBe(false);
    expect(describeLocation(school)).toBe("學校");
    expect(isUnderConstruction(forest)).toBe(true);
    expect(describeLocation(forest)).toBe("森林，建設中");
    expect(isUnderConstruction(location(locationIds.home, "家"))).toBe(false);
    expect(underConstructionLine(forest)).toBe("森林還在建設中，還不能進去喔");
  });
});
