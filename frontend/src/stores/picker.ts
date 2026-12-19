import { defineStore } from "pinia";
import { ref } from "vue";

import type { EpisodeSummary, PickerEpisodeMap } from "@/interfaces/map";
import {
  applyPickerLoadError,
  applyPickerLoadSuccess,
  beginPickerLoad,
  pickerSlotFor,
} from "@/state/pickerSlots";

/**
 * Picker episode id map as a Pinia store (T08, option A): the
 * store holds state only — one slot per location id with its
 * episodes, loading flag, error, and load generation (T02b) —
 * so slots survive route changes and returning to a place shows
 * its previous list while it reloads. Fetching stays in the
 * picker page for now; TanStack Query (T09) takes over loading
 * and caching next, so no request logic lives here.
 */
export const usePickerStore = defineStore("picker", () => {
  const slots = ref<PickerEpisodeMap>({});
  let loadCounter = 0;

  /** The slot for a place, or an empty slot before its first load. */
  function slotFor(locationId: string) {
    return pickerSlotFor(slots.value, locationId);
  }

  /** Start (re)loading a place under a fresh load generation;
   *  returns the generation so the caller can report its result
   *  against it and stale attempts are dropped (T02a). */
  function beginLoad(locationId: string): number {
    loadCounter += 1;
    slots.value = beginPickerLoad(slots.value, locationId, loadCounter);
    return loadCounter;
  }

  function loadSucceeded(
    locationId: string,
    loadCount: number,
    episodes: EpisodeSummary[],
  ) {
    slots.value = applyPickerLoadSuccess(
      slots.value,
      locationId,
      loadCount,
      episodes,
    );
  }

  function loadFailed(locationId: string, loadCount: number, error: string) {
    slots.value = applyPickerLoadError(
      slots.value,
      locationId,
      loadCount,
      error,
    );
  }

  return { slots, slotFor, beginLoad, loadSucceeded, loadFailed };
});
