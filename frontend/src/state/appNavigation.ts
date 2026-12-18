import type { EpisodeSummary, LocationSummary } from "@/interfaces/map";

/**
 * App navigation (F3, US-013 D08-D10): the platform opens on the
 * Strawberry Town map, tapping a place opens episode picking, and
 * tapping an episode loads it into the player. Playback stops at
 * the ending; the parent then goes back to the map or replays.
 * Replay reloads the episode script from the API (option A) so no
 * flow records or segment state can leak into the next viewing —
 * `loadCount` is the reload counter the player keys on, and every
 * replay passes through the loading screen again.
 *
 * This module is the pure screen state machine; App.vue owns the
 * fetching and rendering for each screen.
 */
export type AppScreen = "map" | "picker" | "loading-script" | "playing";

export interface AppNavigation {
  screen: AppScreen;
  location: LocationSummary | null;
  episode: EpisodeSummary | null;
  /** How many times a script load has started; replay increments. */
  loadCount: number;
  /** How many times a picker episode load has started; selecting
   *  a place and retrying increment it so a stale response (or
   *  stale error) from an earlier load can be dropped instead of
   *  overwriting the current place's episode list (T02a). */
  pickerLoadCount: number;
}

export const initialNavigation: AppNavigation = {
  screen: "map",
  location: null,
  episode: null,
  loadCount: 0,
  pickerLoadCount: 0,
};

/** Map -> picker for the tapped place. Starts a new picker load,
 *  invalidating any response still in flight for a previous place. */
export function selectLocation(
  nav: AppNavigation,
  location: LocationSummary,
): AppNavigation {
  return {
    ...nav,
    screen: "picker",
    location,
    episode: null,
    pickerLoadCount: nav.pickerLoadCount + 1,
  };
}

/** Picker retry for the same place: a new load generation, so the
 *  earlier attempt's late response cannot overwrite the retry. */
export function retryPickerLoad(nav: AppNavigation): AppNavigation {
  if (nav.screen !== "picker" || !nav.location) return nav;
  return { ...nav, pickerLoadCount: nav.pickerLoadCount + 1 };
}

/** Whether a picker response captured at `pickerLoadCount` is
 *  still the current load. Stale responses and stale errors are
 *  dropped; leaving the picker also makes a load stale. */
export function isCurrentPickerLoad(
  nav: AppNavigation,
  pickerLoadCount: number,
): boolean {
  return nav.screen === "picker" && nav.pickerLoadCount === pickerLoadCount;
}

/** Picker -> loading the tapped episode's script. */
export function selectEpisode(
  nav: AppNavigation,
  episode: EpisodeSummary,
): AppNavigation {
  return {
    ...nav,
    screen: "loading-script",
    episode,
    loadCount: nav.loadCount + 1,
  };
}

/** Script arrived -> player. Ignored outside loading so a stale
 *  response cannot resurrect playback after back-to-map. */
export function scriptLoaded(nav: AppNavigation): AppNavigation {
  if (nav.screen !== "loading-script") return nav;
  return { ...nav, screen: "playing" };
}

/** Ending replay (D10, option A): reload the same episode from
 *  scratch instead of resetting flow state in place. */
export function replayEpisode(nav: AppNavigation): AppNavigation {
  if (!nav.episode) return nav;
  return {
    ...nav,
    screen: "loading-script",
    loadCount: nav.loadCount + 1,
  };
}

/** Any screen -> town map, clearing the place and episode. The
 *  load counter keeps counting so player keys never repeat. */
export function backToMap(nav: AppNavigation): AppNavigation {
  return { ...nav, screen: "map", location: null, episode: null };
}

/** Player key: a new load (first play or replay) remounts the
 *  player with fresh flow state. */
export function playerKey(nav: AppNavigation): string {
  return `${nav.episode?.id ?? "none"}:${nav.loadCount}`;
}
