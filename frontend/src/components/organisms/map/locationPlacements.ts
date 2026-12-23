import type { LocationPlacement, LocationSummary } from "@/interfaces/map";
import { locationIds } from "@/constants/locationIds";

/**
 * Town-scene placement for known places (F1 option B). Coordinates
 * are fractions of the map box so the scene scales with the screen;
 * the house sits left on the hill, the park arch right by the trees.
 * A place the frontend does not know yet gets the generic building in
 * a fallback row along the bottom path — new places appear on the
 * map as soon as the backend seeds them, artwork catches up later.
 * Keyed by location UUID (T03), like every other frontend registry:
 * the display name is content, so renaming a place in the backend
 * seed must not silently drop its dedicated placement, and two
 * places sharing a name must not share a slot.
 */
const knownPlacements: Record<string, LocationPlacement> = {
  [locationIds.home]: { x: 0.16, y: 0.20 },
  [locationIds.park]: { x: 0.82, y: 0.20 },
  [locationIds.school]: { x: 0.5, y: 0.10 },
};

export function placementFor(
  location: LocationSummary,
  index: number,
): LocationPlacement {
  return (
    knownPlacements[location.id] ?? {
      x: 0.2 + (index % 4) * 0.2,
      y: 0.82,
    }
  );
}

/** Places with a reception scene (US-066): entering shows the
 *  invitation-card reception point, so the place is enterable even
 *  with no published situation yet — an empty mailbox is a real
 *  state, not construction. School first; home and park join when
 *  their reception scenes land. */
const receptionLocationIds = new Set<string>([locationIds.school]);

export function hasReceptionScene(location: LocationSummary): boolean {
  return receptionLocationIds.has(location.id);
}

/** A place with no published situation is empty and presented as
 *  under construction, unless it has a reception scene. Generic
 *  for every place: future forest/shops get the same treatment
 *  until their first situation is published. */
export function isUnderConstruction(location: LocationSummary): boolean {
  return location.publishedSituationCount === 0 && !hasReceptionScene(location);
}

/** Spoken description when a place is hovered or touch-previewed
 *  : just the place name, or name plus under
 *  construction for an empty place. The learning goal is spoken on
 *  the situation list, where it belongs. */
export function describeLocation(location: LocationSummary): string {
  return isUnderConstruction(location)
    ? `${location.name}，建設中`
    : location.name;
}

/** Spoken line when an under-construction place is tapped: name
 *  substituted, generic for every empty place. */
export function underConstructionLine(location: LocationSummary): string {
  return `${location.name}還在建設中，還不能進去喔`;
}
