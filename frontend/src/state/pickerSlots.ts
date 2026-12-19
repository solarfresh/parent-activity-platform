import { ref } from "vue";

import type {
  EpisodeSummary,
  PickerEpisodeMap,
  PickerEpisodeSlot,
} from "@/interfaces/map";

/**
 * Picker episode id map (T02b, option A): one slot per location
 * id holding that place's episodes, loading flag, and error.
 * Entering a place always reloads so newly published episodes
 * appear; the previous list stays in the slot while reloading.
 * The load counter is the slot's load generation: a late
 * response writes back into its own place's slot (leaving other
 * places untouched) only while its counter still matches, so an
 * older attempt for the same place is dropped (T02a).
 *
 * The slots live in a module-level ref so they survive route
 * changes: returning to a place shows its previous list while it
 * reloads. Screen navigation itself is the router's job (T07);
 * this module only holds picker data. Pinia (T08) is where this
 * state moves next.
 */
export const pickerSlots = ref<PickerEpisodeMap>({});

let pickerLoadCounter = 0;

/** Next picker load generation, shared across places so a stale
 *  attempt never matches a newer slot. */
export function nextPickerLoadCount(): number {
  pickerLoadCounter += 1;
  return pickerLoadCounter;
}

const emptyPickerSlot: PickerEpisodeSlot = {
  episodes: null,
  loading: false,
  error: null,
  loadCount: 0,
};

/** The slot for a place, or an empty slot before its first load. */
export function pickerSlotFor(
  slots: PickerEpisodeMap,
  locationId: string,
): PickerEpisodeSlot {
  return slots[locationId] ?? emptyPickerSlot;
}

/** Start (re)loading a place: mark its slot loading under the new
 *  counter, clear the error, keep the previous list showing. */
export function beginPickerLoad(
  slots: PickerEpisodeMap,
  locationId: string,
  loadCount: number,
): PickerEpisodeMap {
  const slot = pickerSlotFor(slots, locationId);
  return {
    ...slots,
    [locationId]: { ...slot, loading: true, error: null, loadCount },
  };
}

/** A load finished: store its episodes in its own place's slot.
 *  Dropped when a newer load for the same place has taken over. */
export function applyPickerLoadSuccess(
  slots: PickerEpisodeMap,
  locationId: string,
  loadCount: number,
  episodes: EpisodeSummary[],
): PickerEpisodeMap {
  const slot = slots[locationId];
  if (!slot || slot.loadCount !== loadCount) return slots;
  return {
    ...slots,
    [locationId]: { episodes, loading: false, error: null, loadCount },
  };
}

/** A load failed: record the error in its own place's slot,
 *  keeping the previous list. Dropped when superseded, as above. */
export function applyPickerLoadError(
  slots: PickerEpisodeMap,
  locationId: string,
  loadCount: number,
  error: string,
): PickerEpisodeMap {
  const slot = slots[locationId];
  if (!slot || slot.loadCount !== loadCount) return slots;
  return {
    ...slots,
    [locationId]: { ...slot, loading: false, error },
  };
}
