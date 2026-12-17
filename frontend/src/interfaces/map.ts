/**
 * Town map contract (F1, US-013 decisions D01-D13).
 *
 * The map is the app entry: the child sees Strawberry Town, places
 * sit on the town scene, hovering (or touch-previewing) a place
 * describes it by voice, and tapping it selects it. Episode picking
 * (F2) and playback wiring (F3) hang off the select-location event;
 * the map itself only presents places and reports the selection.
 */

/** One place on the town map, as the locations API returns it.
 *  Ids are UUIDs; the name and learning goal are the display text. */
export interface LocationSummary {
  id: string;
  name: string;
  world_id: string;
  learning_goal: string;
  sort_order: number;
}

/** Where a place sits on the town scene, as fractions of the map
 *  box, plus which dedicated marker picture it uses. Placement is
 *  frontend presentation (option B town scene), keyed by the
 *  location's display name until places carry their own artwork id;
 *  an unknown place still renders with the generic marker at a
 *  fallback slot instead of disappearing. */
export interface LocationPlacement {
  x: number;
  y: number;
  marker: "home" | "park" | "generic";
}

export interface TownMapProps {
  locations: LocationSummary[];
}

export interface TownMapEmits {
  /** The child tapped a place; F2 episode picking takes it from here. */
  "select-location": [location: LocationSummary];
}

/** One published episode at a place, as the location-episodes API
 *  returns it (B3 episode summary shape). The title is the display
 *  and spoken text; the UUID keys the picture registry and F3
 *  playback. */
export interface EpisodeSummary {
  id: string;
  title: string;
  status: string;
  location_id: string;
  revision: number;
  format_version: string;
}

export interface EpisodePickerProps {
  location: LocationSummary;
  episodes: EpisodeSummary[];
}

export interface EpisodePickerEmits {
  /** The child tapped an episode picture; F3 playback takes it. */
  "select-episode": [episode: EpisodeSummary];
  /** Back to the town map without choosing. */
  "back-to-map": [];
}
