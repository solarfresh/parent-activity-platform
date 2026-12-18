import type { LocationPlacement, LocationSummary } from "@/interfaces/map";
import { locationIds } from "@/vocabularyIds";

/**
 * Town-scene placement for known places (F1 option B). Coordinates
 * are fractions of the map box so the scene scales with the screen;
 * the house sits left on the hill, the park arch right by the trees.
 * A place the frontend does not know yet gets the generic marker in
 * a fallback row along the bottom path — new places appear on the
 * map as soon as the backend seeds them, artwork catches up later.
 * Keyed by location UUID (T03), like every other frontend registry:
 * the display name is content, so renaming a place in the backend
 * seed must not silently drop its dedicated placement, and two
 * places sharing a name must not share a slot.
 */
const knownPlacements: Record<string, LocationPlacement> = {
  [locationIds.home]: { x: 0.24, y: 0.52, marker: "home" },
  [locationIds.park]: { x: 0.74, y: 0.52, marker: "park" },
};

export function placementFor(
  location: LocationSummary,
  index: number,
): LocationPlacement {
  return (
    knownPlacements[location.id] ?? {
      x: 0.2 + (index % 4) * 0.2,
      y: 0.82,
      marker: "generic",
    }
  );
}

/** Spoken description when a place is hovered or touch-previewed:
 *  the place name first for the child, then the learning goal so a
 *  co-watching parent hears what this place practices. */
export function describeLocation(location: LocationSummary): string {
  return location.learning_goal
    ? `${location.name}，${location.learning_goal}`
    : location.name;
}
