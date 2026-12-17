import { describe, expect, it } from "vitest";

import {
  describeEpisode,
  episodePictureFor,
} from "@/components/organisms/map/episodePictures";
import type { EpisodeSummary } from "@/interfaces/map";
import { episodeIds } from "@/vocabularyIds";

function episode(id: string, title = "某一集"): EpisodeSummary {
  return {
    id,
    title,
    status: "published",
    location_id: "00000000-0000-5000-8000-000000000001",
    revision: 1,
    format_version: "1",
  };
}

describe("episode picture registry", () => {
  it("gives the known episodes dedicated pictures by UUID", () => {
    expect(episodePictureFor(episode(episodeIds.eggTartTransformation))).toBe(
      "snack",
    );
    expect(episodePictureFor(episode(episodeIds.lookThenAsk))).toBe("park");
  });

  it("keeps an unregistered episode visible with the generic picture", () => {
    expect(
      episodePictureFor(episode("00000000-0000-5000-8000-000000000099")),
    ).toBe("generic");
  });

  it("speaks the episode title as the voice preview", () => {
    expect(describeEpisode(episode(episodeIds.lookThenAsk, "先看一看，再問一問"))).toBe(
      "先看一看，再問一問",
    );
  });
});
