import { describe, expect, it } from "vitest";

import type { EpisodeSummary, LocationSummary } from "@/interfaces/map";
import {
  applyPickerLoadError,
  applyPickerLoadSuccess,
  beginPickerLoad,
  nextPickerLoadCount,
  pickerSlotFor,
} from "@/state/pickerSlots";

// Screen navigation moved to Vue Router (T07); what remains here
// is the picker data layer: the T02a load-generation counter and
// the T02b episode id map. The old screen-machine cases map to
// router.test.ts (routes resolve) and the player page wiring
// guard in appScriptValidation.test.ts.
const home: LocationSummary = {
  id: "11111111-1111-5111-8111-111111111111",
  name: "家",
  worldId: "99999999-9999-5999-8999-999999999999",
  learningGoal: "注音二拼",
  sortOrder: 1,
};
const park: LocationSummary = {
  ...home,
  id: "33333333-3333-5333-8333-333333333333",
  name: "公園",
  learningGoal: "社會參照",
  sortOrder: 2,
};
const snack: EpisodeSummary = {
  id: "22222222-2222-5222-8222-222222222222",
  title: "小兔子做點心",
  status: "published",
  locationId: home.id,
  revision: 1,
  formatVersion: "1",
};

describe("picker load counter (T02a)", () => {
  it("every load gets a fresh, increasing generation", () => {
    const first = nextPickerLoadCount();
    const second = nextPickerLoadCount();
    expect(second).toBe(first + 1);
  });
});

describe("picker episode id map (T02b)", () => {
  const parkEpisode: EpisodeSummary = {
    ...snack,
    id: "44444444-4444-5444-8444-444444444444",
    title: "先看一看，再問一問",
    locationId: park.id,
  };

  it("loading: begin marks the slot loading with no list yet", () => {
    const slots = beginPickerLoad({}, home.id, 1);
    expect(pickerSlotFor(slots, home.id)).toMatchObject({
      episodes: null,
      loading: true,
      error: null,
    });
    expect(pickerSlotFor(slots, park.id).episodes).toBeNull();
  });

  it("A late, B first: A's response writes A's slot, B untouched", () => {
    let slots = beginPickerLoad({}, home.id, 1);
    slots = beginPickerLoad(slots, park.id, 2);
    slots = applyPickerLoadSuccess(slots, park.id, 2, [parkEpisode]);
    // Home's response arrives after park's: it lands in home's
    // slot and does not overwrite park's list.
    slots = applyPickerLoadSuccess(slots, home.id, 1, [snack]);
    expect(pickerSlotFor(slots, park.id).episodes).toEqual([parkEpisode]);
    expect(pickerSlotFor(slots, home.id).episodes).toEqual([snack]);
    expect(pickerSlotFor(slots, home.id).loading).toBe(false);
  });

  it("returning to a place shows its previous list while reloading", () => {
    let slots = applyPickerLoadSuccess(
      beginPickerLoad({}, home.id, 1),
      home.id,
      1,
      [snack],
    );
    slots = beginPickerLoad(slots, home.id, 2);
    expect(pickerSlotFor(slots, home.id)).toMatchObject({
      episodes: [snack],
      loading: true,
      error: null,
    });
  });

  it("retry reloads only that place; its older attempt is dropped", () => {
    let slots = applyPickerLoadSuccess(
      beginPickerLoad({}, park.id, 1),
      park.id,
      1,
      [parkEpisode],
    );
    slots = beginPickerLoad(slots, home.id, 2);
    const parkSlot = pickerSlotFor(slots, park.id);
    // Retry home under a new counter; the first attempt's late
    // success and late error must not overwrite the retry.
    slots = beginPickerLoad(slots, home.id, 3);
    expect(applyPickerLoadSuccess(slots, home.id, 2, [snack])).toBe(slots);
    expect(applyPickerLoadError(slots, home.id, 2, "late")).toBe(slots);
    slots = applyPickerLoadSuccess(slots, home.id, 3, [snack]);
    expect(pickerSlotFor(slots, home.id).episodes).toEqual([snack]);
    expect(pickerSlotFor(slots, park.id)).toBe(parkSlot);
  });

  it("a reload error keeps the previous list and records the error", () => {
    let slots = applyPickerLoadSuccess(
      beginPickerLoad({}, home.id, 1),
      home.id,
      1,
      [snack],
    );
    slots = beginPickerLoad(slots, home.id, 2);
    slots = applyPickerLoadError(slots, home.id, 2, "network down");
    expect(pickerSlotFor(slots, home.id)).toMatchObject({
      episodes: [snack],
      loading: false,
      error: "network down",
    });
  });
});
