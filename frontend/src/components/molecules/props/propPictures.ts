import type { Component } from "vue";
import CaramelSaucePicture from "./pictures/CaramelSaucePicture.vue";
import EggTartPicture from "./pictures/EggTartPicture.vue";
import JuicePicture from "./pictures/JuicePicture.vue";
import MilkCustardPicture from "./pictures/MilkCustardPicture.vue";
import MilkPicture from "./pictures/MilkPicture.vue";
import OvenPicture from "./pictures/OvenPicture.vue";
import RefrigeratorPicture from "./pictures/RefrigeratorPicture.vue";
import StrawberrySaucePicture from "./pictures/StrawberrySaucePicture.vue";

/**
 * Prop picture registry: the platform's illustration vocabulary as
 * data. Script data references a picture by stable id; this object
 * maps each id to its information (label, viewBox) and to the
 * component that draws it. Drawings stay component templates — no
 * SVG strings, no v-html — so parameters and animation can be
 * added to a drawing later without changing the registry shape.
 *
 * The id list is enumerable (`propPictureIds`) for load-time id
 * validation (R2b) and for matching the DB vocabulary table later:
 * the same ids key both. Adding a picture means adding one drawing
 * component and one entry here; script data shape does not change.
 */
export interface PropPictureEntry {
  /** Name for the co-viewing parent, e.g. shown in aria-label. */
  label: string;
  /** SVG viewBox the drawing is authored in. */
  viewBox: string;
  /** Component rendering the drawing inside PropPicture's <svg>. */
  component: Component;
}

export const propPictures = {
  "egg-tart": { label: "蛋塔", viewBox: "0 0 200 160", component: EggTartPicture },
  "milk-custard": {
    label: "奶酪",
    viewBox: "0 0 200 160",
    component: MilkCustardPicture,
  },
  oven: { label: "烤箱", viewBox: "0 0 200 160", component: OvenPicture },
  refrigerator: {
    label: "冰箱",
    viewBox: "0 0 200 160",
    component: RefrigeratorPicture,
  },
  "strawberry-sauce": {
    label: "草莓醬",
    viewBox: "0 0 200 160",
    component: StrawberrySaucePicture,
  },
  "caramel-sauce": {
    label: "焦糖醬",
    viewBox: "0 0 200 160",
    component: CaramelSaucePicture,
  },
  milk: { label: "牛奶", viewBox: "0 0 200 160", component: MilkPicture },
  juice: { label: "果汁", viewBox: "0 0 200 160", component: JuicePicture },
} as const satisfies Record<string, PropPictureEntry>;

/** A picture id that exists in the registry. Script data keeps
 *  pictureId as string (scripts come from data, later the DB, and
 *  an unknown id must render a placeholder, not fail to compile);
 *  consumers that want the narrowed type can use this. */
export type PropPictureId = keyof typeof propPictures;

/** Every registered picture id, for validation and DB matching. */
export const propPictureIds = Object.keys(propPictures) as PropPictureId[];

/** Registry lookup that accepts any script string id. */
export function getPropPicture(pictureId: string): PropPictureEntry | undefined {
  return (propPictures as Record<string, PropPictureEntry>)[pictureId];
}
