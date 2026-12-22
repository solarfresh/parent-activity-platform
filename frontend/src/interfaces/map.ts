/**
 * Town map contract (F1, US-013 decisions D01-D13).
 *
 * The map is the app entry: the child sees Strawberry Town, places
 * sit on the town scene, hovering (or touch-previewing) a place
 * describes it by voice, and tapping it selects it. Situation picking
 * (F2) and playback wiring (F3) hang off the select-location event;
 * the map itself only presents places and reports the selection.
 */

/** One place on the town map, as the locations API returns it.
 *  Ids are UUIDs; the name is the display text. The learning goal
 *  belongs to the situation, not the place. */
export interface LocationSummary {
  id: string;
  name: string;
  worldId: string;
  sortOrder: number;
  /** Published situations at this place; 0 means empty and the
   *  map presents it as under construction (D06, generic). */
  publishedSituationCount: number;
}

/** Where a place sits on the town scene, as fractions of the map
 *  box. Placement is frontend presentation, keyed by the location
 *  UUID in the placement registry; the building picture itself is
 *  the building registry's concern (buildings/buildingPictures). */
export interface LocationPlacement {
  x: number;
  y: number;
}

export interface TownMapProps {
  locations: LocationSummary[];
}

export interface TownMapEmits {
  /** The child tapped a place; F2 situation picking takes it from here. */
  "select-location": [location: LocationSummary];
}

/** One published situation at a place, as the location-situations API
 *  returns it (B3 situation summary shape). The name is the display
 *  and spoken text, learningGoal the small label for parents; the UUID keys the picture registry and F3
 *  playback. */
export interface LearningSituationSummary {
  id: string;
  name: string;
  learningGoal: string;
  title: string;
  status: string;
  locationId: string;
  revision: number;
  formatVersion: string;
  /** Invitation-card fields (US-068): null until the situation has
   *  a card, so "no sender" cannot be mistaken for a valid id. */
  senderId: string | null;
  representativePropId: string | null;
  invitationText: string;
}

export interface SituationPickerProps {
  location: LocationSummary;
  /** Null until the first load for this place finishes. */
  situations: LearningSituationSummary[] | null;
  loading: boolean;
  error: string | null;
}

export interface SituationPickerEmits {
  /** The child tapped a situation picture; F3 playback takes it. */
  "select-situation": [situation: LearningSituationSummary];
  /** Back to the town map without choosing. */
  "back-to-map": [];
  /** Reload this place's situations after a load error. */
  retry: [];
}

export interface TownEmptyStateEmits {
  /** Parent tapped retry on the empty town; the page refetches. */
  retry: [];
}
