import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";

import type { EpisodeSummary } from "@/interfaces/map";
import { usePickerStore } from "@/stores/picker";

// T08: picker state lives in the Pinia store; fetching stays in
// the page (T09). These cases pin the store contract the page
// relies on: per-place slots, fresh load generations, and stale
// results dropped instead of overwriting a newer attempt.
const homeId = "11111111-1111-5111-8111-111111111111";
const parkId = "33333333-3333-5333-8333-333333333333";
const snack: EpisodeSummary = {
  id: "22222222-2222-5222-8222-222222222222",
  title: "小兔子做點心",
  status: "published",
  locationId: homeId,
  revision: 1,
  formatVersion: "1",
};

describe("picker store (T08)", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("unknown place reads as an empty, not-loading slot", () => {
    const store = usePickerStore();
    expect(store.slotFor(homeId)).toMatchObject({
      episodes: null,
      loading: false,
      error: null,
    });
  });

  it("beginLoad marks only that place loading, keeping its list", () => {
    const store = usePickerStore();
    const first = store.beginLoad(homeId);
    store.loadSucceeded(homeId, first, [snack]);
    store.beginLoad(homeId);
    expect(store.slotFor(homeId)).toMatchObject({
      episodes: [snack],
      loading: true,
      error: null,
    });
    expect(store.slotFor(parkId).loading).toBe(false);
  });

  it("each beginLoad gets a fresh, increasing generation", () => {
    const store = usePickerStore();
    expect(store.beginLoad(homeId)).toBeLessThan(store.beginLoad(parkId));
  });

  it("a stale success is dropped after a newer load begins", () => {
    const store = usePickerStore();
    const stale = store.beginLoad(homeId);
    store.beginLoad(homeId);
    store.loadSucceeded(homeId, stale, [snack]);
    expect(store.slotFor(homeId)).toMatchObject({
      episodes: null,
      loading: true,
    });
  });

  it("a failed load records the error and keeps the previous list", () => {
    const store = usePickerStore();
    const first = store.beginLoad(homeId);
    store.loadSucceeded(homeId, first, [snack]);
    const retry = store.beginLoad(homeId);
    store.loadFailed(homeId, retry, "選集載入失敗");
    expect(store.slotFor(homeId)).toMatchObject({
      episodes: [snack],
      loading: false,
      error: "選集載入失敗",
    });
  });
});
