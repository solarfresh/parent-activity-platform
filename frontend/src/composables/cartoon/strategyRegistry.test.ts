import { describe, expect, it } from "vitest";

import { seekFeedbackStrategies } from "@/composables/cartoon/strategyRegistry";
import type { SeekSegment } from "@/interfaces/flow";

function seekSegment(): SeekSegment {
  return {
    id: "seek-1",
    type: "seek",
    speaker: "speaker-1",
    guideSpeaker: "speaker-2",
    fromRecord: "symbol",
    introTemplate: "intro",
    foundTemplate: "found",
    guideTemplate: "guide",
    wrongOnceText: "不是那裡，再找找看！",
    wrongOnceAudio: "wrong-once",
    wrongTwiceText: "它躲在亮亮的地方喔！",
    wrongTwiceAudio: "wrong-twice",
    feedbackStrategy: "practice-ladder",
    next: "done",
  } as SeekSegment;
}

describe("seekFeedbackStrategies (US-080 T06)", () => {
  it("practice-ladder: first wrong gets the try-again line, no glow", () => {
    const decision = seekFeedbackStrategies["practice-ladder"](
      1,
      seekSegment(),
    );
    expect(decision).toEqual({
      text: "不是那裡，再找找看！",
      audioKey: "wrong-once",
      glow: false,
    });
  });

  it("practice-ladder: second and later wrongs get the hint line and glow", () => {
    for (const wrongs of [2, 3]) {
      const decision = seekFeedbackStrategies["practice-ladder"](
        wrongs,
        seekSegment(),
      );
      expect(decision).toEqual({
        text: "它躲在亮亮的地方喔！",
        audioKey: "wrong-twice",
        glow: true,
      });
    }
  });

  it("quiz-no-hints: every wrong gets the same feedback line and never glows", () => {
    for (const wrongs of [1, 2, 3]) {
      const decision = seekFeedbackStrategies["quiz-no-hints"](
        wrongs,
        seekSegment(),
      );
      expect(decision).toEqual({
        text: "不是那裡，再找找看！",
        audioKey: "wrong-once",
        glow: false,
      });
    }
  });
});
