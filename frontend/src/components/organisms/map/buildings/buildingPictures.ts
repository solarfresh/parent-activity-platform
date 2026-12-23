import type { Component } from "vue";

import { locationIds } from "@/constants/locationIds";
import GenericBuilding from "./GenericBuilding.vue";
import HomeBuilding from "./HomeBuilding.vue";
import ParkBuilding from "./ParkBuilding.vue";
import SchoolBuilding from "./SchoolBuilding.vue";

/**
 * Building registry: one independent file per building, like
 * characters and props, keyed by the location UUID so a backend
 * rename does not drop the dedicated building. An unknown place
 * gets the generic building instead of disappearing.
 */
const buildingPictures: Record<string, Component> = {
  [locationIds.home]: HomeBuilding,
  [locationIds.park]: ParkBuilding,
  [locationIds.school]: SchoolBuilding,
};

export function buildingFor(locationId: string): Component {
  return buildingPictures[locationId] ?? GenericBuilding;
}
