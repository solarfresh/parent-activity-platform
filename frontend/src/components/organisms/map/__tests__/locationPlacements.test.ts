import { describe, expect, it } from "vitest";

import {
  describeLocation,
  placementFor,
} from "@/components/organisms/map/locationPlacements";
import type { LocationSummary } from "@/interfaces/map";

function location(name: string, learningGoal = ""): LocationSummary {
  return {
    id: "00000000-0000-5000-8000-000000000001",
    name,
    world_id: "00000000-0000-5000-8000-000000000002",
    learning_goal: learningGoal,
    sort_order: 1,
  };
}

describe("town map placements", () => {
  it("places home and park on the town scene with dedicated markers", () => {
    expect(placementFor(location("家"), 0).marker).toBe("home");
    expect(placementFor(location("公園"), 1).marker).toBe("park");
    expect(placementFor(location("家"), 0).x).toBeLessThan(
      placementFor(location("公園"), 1).x,
    );
  });

  it("keeps an unknown place visible with the generic marker", () => {
    const placement = placementFor(location("學校"), 2);
    expect(placement.marker).toBe("generic");
    expect(placement.x).toBeGreaterThan(0);
    expect(placement.x).toBeLessThan(1);
    expect(placement.y).toBeGreaterThan(0);
    expect(placement.y).toBeLessThan(1);
  });

  it("describes a place by name and learning goal for voice preview", () => {
    expect(describeLocation(location("公園", "社會參照"))).toBe(
      "公園，社會參照",
    );
    expect(describeLocation(location("公園"))).toBe("公園");
  });
});
