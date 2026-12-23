import type { LearningSituationSummary } from "@/interfaces/map";
import { situationIds } from "@/constants/locationIds";

/**
 * LearningSituation picture registry (F2 option A): dedicated artwork keyed
 * by situation UUID, the same registration pattern as prop pictures
 * and location placements. A new situation needs an entry here to get
 * its own picture; until then it still appears in situation picking
 * with the generic picture instead of disappearing, so publishing
 * a situation never waits on frontend artwork.
 */
export type SituationPictureKind = "snack" | "park" | "generic";

const knownPictures: Record<string, SituationPictureKind> = {
  // 小兔子做點心給媽媽 (home, zhuyin snack)
  [situationIds.eggTartTransformation]: "snack",
  // 先看一看，再問一問 (park, social referencing)
  [situationIds.lookThenAsk]: "park",
};

export function situationPictureFor(situation: LearningSituationSummary): SituationPictureKind {
  return knownPictures[situation.id] ?? "generic";
}

/** Spoken preview when a situation is hovered or touch-previewed:
 *  the situation name, so a child who cannot read yet hears what
 *  tapping the picture will play (D06/D09). */
export function describeSituation(situation: LearningSituationSummary): string {
  return situation.name;
}
