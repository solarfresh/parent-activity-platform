import type { Component } from "vue";

import { backgroundKeys } from "@/constants/vocabularyKeys";

import GardenScene from "./GardenScene.vue";
import KitchenScene from "./KitchenScene.vue";
import ParkScene from "./ParkScene.vue";

/**
 * Scene background registry (issue #56): the background vocabulary
 * as data, modelled on the propPictures registry. A script scene
 * references its background by UUID id (`backgroundId`, vocabularyKeys); this
 * object maps each id to its information (label) and to the
 * component that draws it. Drawings stay component templates — no
 * SVG strings, no v-html.
 *
 * Background identity and stage palette are separate vocabulary:
 * `backgroundId` decides what place the scene is (kitchen, garden),
 * `stageMode` decides the colour mood (warm, cool, magic, garden);
 * both are UUID vocabulary ids bound by key in vocabularyKeys
 * and is passed to the background component as its mode.
 *
 * The id list is enumerable (`sceneBackgroundIds`) for load-time
 * id validation and for matching the DB vocabulary table: the same
 * ids key both. Adding a background means adding one drawing
 * component and one entry here; script data shape does not change.
 * An id with no entry is a script error and load validation
 * rejects it by name — there is no fallback background.
 */
export interface SceneBackgroundEntry {
  /** Name for the co-viewing parent, e.g. shown in aria-label. */
  label: string;
  /** Component rendering the background, given the stage mode. */
  component: Component;
}

export const sceneBackgrounds = {
  [backgroundKeys.kitchen]: { label: "廚房", component: KitchenScene },
  [backgroundKeys.garden]: { label: "花園", component: GardenScene },
  [backgroundKeys.park]: { label: "公園", component: ParkScene },
} as const satisfies Record<string, SceneBackgroundEntry>;

/** A background id that exists in the registry. Script data keeps
 *  backgroundId as string (scripts come from data, later the DB);
 *  consumers that want the narrowed type can use this. */
export type SceneBackgroundId = keyof typeof sceneBackgrounds;

/** Every registered background id, for validation and DB matching. */
export const sceneBackgroundIds = Object.keys(
  sceneBackgrounds,
) as SceneBackgroundId[];

/** Registry lookup that accepts any script string id; undefined
 *  means the script references a background that does not exist. */
export function getSceneBackground(
  backgroundId: string,
): SceneBackgroundEntry | undefined {
  return (sceneBackgrounds as Record<string, SceneBackgroundEntry>)[
    backgroundId
  ];
}
