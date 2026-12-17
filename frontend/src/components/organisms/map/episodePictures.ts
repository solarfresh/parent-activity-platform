import type { EpisodeSummary } from "@/interfaces/map";
import { episodeIds } from "@/vocabularyIds";

/**
 * Episode picture registry (F2 option A): dedicated artwork keyed
 * by episode UUID, the same registration pattern as prop pictures
 * and location placements. A new episode needs an entry here to get
 * its own picture; until then it still appears in episode picking
 * with the generic picture instead of disappearing, so publishing
 * an episode never waits on frontend artwork.
 */
export type EpisodePictureKind = "snack" | "park" | "generic";

const knownPictures: Record<string, EpisodePictureKind> = {
  // 小兔子做點心給媽媽 (home, zhuyin snack)
  [episodeIds.eggTartTransformation]: "snack",
  // 先看一看，再問一問 (park, social referencing)
  [episodeIds.lookThenAsk]: "park",
};

export function episodePictureFor(episode: EpisodeSummary): EpisodePictureKind {
  return knownPictures[episode.id] ?? "generic";
}

/** Spoken preview when an episode is hovered or touch-previewed:
 *  the episode title, so a child who cannot read yet hears what
 *  tapping the picture will play (D06/D09). */
export function describeEpisode(episode: EpisodeSummary): string {
  return episode.title;
}
