import { describe, expect, it } from "vitest";

import type { EpisodeSummary, LocationSummary } from "@/interfaces/map";
import {
  applyPickerLoadError,
  applyPickerLoadSuccess,
  backToMap,
  beginPickerLoad,
  initialNavigation,
  isCurrentPickerLoad,
  pickerSlotFor,
  playerKey,
  replayEpisode,
  retryPickerLoad,
  scriptLoaded,
  selectEpisode,
  selectLocation,
} from "@/state/appNavigation";

const home: LocationSummary = {
  id: "11111111-1111-5111-8111-111111111111",
  name: "家",
  world_id: "99999999-9999-5999-8999-999999999999",
  learning_goal: "注音二拼",
  sort_order: 1,
};
const park: LocationSummary = {
  ...home,
  id: "33333333-3333-5333-8333-333333333333",
  name: "公園",
  learning_goal: "社會參照",
  sort_order: 2,
};
const snack: EpisodeSummary = {
  id: "22222222-2222-5222-8222-222222222222",
  title: "小兔子做點心",
  status: "published",
  location_id: home.id,
  revision: 1,
  format_version: "1",
};

function playing() {
  return scriptLoaded(
    selectEpisode(selectLocation(initialNavigation, home), snack),
  );
}

describe("app navigation (F3)", () => {
  it("opens on the map and walks map -> picker -> loading -> playing", () => {
    expect(initialNavigation.screen).toBe("map");
    const picker = selectLocation(initialNavigation, home);
    expect(picker.screen).toBe("picker");
    expect(picker.location).toBe(home);
    const loading = selectEpisode(picker, snack);
    expect(loading.screen).toBe("loading-script");
    expect(loading.episode).toBe(snack);
    expect(scriptLoaded(loading).screen).toBe("playing");
  });

  it("replay reloads: back through loading with a fresh player key", () => {
    const first = playing();
    const replay = replayEpisode(first);
    expect(replay.screen).toBe("loading-script");
    expect(replay.episode).toBe(snack);
    expect(replay.loadCount).toBe(first.loadCount + 1);
    expect(playerKey(replay)).not.toBe(playerKey(first));
    expect(scriptLoaded(replay).screen).toBe("playing");
  });

  it("back to map clears place and episode from picker and player", () => {
    const fromPlayer = backToMap(playing());
    expect(fromPlayer).toMatchObject({
      screen: "map",
      location: null,
      episode: null,
    });
    const fromPicker = backToMap(selectLocation(initialNavigation, home));
    expect(fromPicker.screen).toBe("map");
    expect(fromPicker.location).toBeNull();
  });

  it("a stale script response cannot resurrect playback after back-to-map", () => {
    const loading = selectEpisode(
      selectLocation(initialNavigation, home),
      snack,
    );
    const back = backToMap(loading);
    expect(scriptLoaded(back).screen).toBe("map");
  });

  it("replay without an episode is a no-op", () => {
    expect(replayEpisode(initialNavigation)).toBe(initialNavigation);
  });
});

describe("picker load counter (T02a)", () => {
  it("normal load: the captured counter is current", () => {
    const picker = selectLocation(initialNavigation, home);
    expect(isCurrentPickerLoad(picker, picker.pickerLoadCount)).toBe(true);
  });

  it("A late, B first: only B's load stays current", () => {
    const a = selectLocation(initialNavigation, home);
    const b = selectLocation(backToMap(a), park);
    expect(isCurrentPickerLoad(b, a.pickerLoadCount)).toBe(false);
    expect(isCurrentPickerLoad(b, b.pickerLoadCount)).toBe(true);
  });

  it("a stale error uses the same guard and is dropped", () => {
    const a = selectLocation(initialNavigation, home);
    const b = selectLocation(backToMap(a), park);
    // App checks isCurrentPickerLoad in both the success and the
    // error path before assigning pickerEpisodes / pickerError.
    expect(isCurrentPickerLoad(b, a.pickerLoadCount)).toBe(false);
  });

  it("same-place retry: only the latest attempt stays current", () => {
    const first = selectLocation(initialNavigation, home);
    const retry = retryPickerLoad(first);
    expect(retry.pickerLoadCount).toBe(first.pickerLoadCount + 1);
    expect(isCurrentPickerLoad(retry, first.pickerLoadCount)).toBe(false);
    expect(isCurrentPickerLoad(retry, retry.pickerLoadCount)).toBe(true);
  });

  it("leaving the picker makes an in-flight load stale", () => {
    const picker = selectLocation(initialNavigation, home);
    expect(
      isCurrentPickerLoad(backToMap(picker), picker.pickerLoadCount),
    ).toBe(false);
  });
});

describe("picker episode id map (T02b)", () => {
  const parkEpisode: EpisodeSummary = {
    ...snack,
    id: "44444444-4444-5444-8444-444444444444",
    title: "先看一看，再問一問",
    location_id: park.id,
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
