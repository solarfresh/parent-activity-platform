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
  [locationIds.school]: { x: 0.5, y: 0.34, marker: "school" },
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

/** A place with no published situation is empty and presented as
 *  under construction (D06). Generic for every place, not only the
 *  school: future forest/shops get the same treatment until their
 *  first situation is published. */
export function isUnderConstruction(location: LocationSummary): boolean {
  return location.publishedSituationCount === 0;
}

/** Spoken description when a place is hovered or touch-previewed
 *  (D15 lines): just the place name, or name plus under
 *  construction for an empty place. The learning goal is spoken on
 *  the situation list, where it belongs. */
export function describeLocation(location: LocationSummary): string {
  return isUnderConstruction(location)
    ? `${location.name}，建設中`
    : location.name;
}
