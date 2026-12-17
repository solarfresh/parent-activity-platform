import { describe, expect, it } from "vitest";

import type { EpisodeSummary, LocationSummary } from "@/interfaces/map";
import {
  backToMap,
  initialNavigation,
  playerKey,
  replayEpisode,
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
