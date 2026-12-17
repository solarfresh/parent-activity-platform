import { describe, expect, it } from "vitest";

import { propPictureIds } from "@/components/molecules/props/propPictures";
import { sceneBackgroundIds } from "@/components/organisms/scene/sceneBackgrounds";
import { validateScript } from "@/composables/useScriptFlow";
import {
  backgroundIds as backgroundVocabularyIds,
  propIds,
} from "@/vocabularyIds";

import { parkEpisode, play } from "./scriptFlowTestUtils";

/** Park (social-referencing) episode playthroughs. */

describe("park episode playthroughs", () => {
  const base = { appearance: "heart", clap1: "clap", clap2: "clap", clap3: "clap", clap4: "clap", clap5: "clap", goodbye: "wave" };
  const paths = [
    { watchReaction: "grab", joinReaction: "take", catReaction: "ignore", restReaction: "keep", trace: "慢慢來喔" },
    { watchReaction: "shout", joinReaction: "away", catReaction: "hide", restReaction: "shout", trace: "小小聲就好" },
    { watchReaction: "wave", joinReaction: "ask", catReaction: "greet", restReaction: "sit", trace: "謝謝你陪我" },
  ] as const;
  for (const path of paths) {
    it(`plays watch=${path.watchReaction} join=${path.joinReaction} cat=${path.catReaction} rest=${path.restReaction} to ending`, () => {
      const run = play(parkEpisode, { ...base, ...path });
      expect(run.flow.waitingFor.value).toBe("ended");
      expect(run.visited.at(-1)).toBe("p71-ending");
      expect(run.backgroundIds).toEqual(new Set([backgroundVocabularyIds.park]));
      expect(run.propBySegment.get("p06-bear-wall")?.id).toBe(propIds.ball);
      const allText = [...run.bubbleBySegment.values()].join("");
      expect(allText).toContain(path.trace);
      expect(allText).toContain("先看一看，再問一問；朋友累了，陪他休息");
      // Clap/count participation ran five times.
      expect(run.visited.filter((id) => id.includes("-count-"))).toHaveLength(5);
    });
  }
  it("validates park episode pictures and background", () => {
    expect(() => validateScript(parkEpisode, propPictureIds, sceneBackgroundIds)).not.toThrow();
  });
});

