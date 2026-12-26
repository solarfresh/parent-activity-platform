import { describe, expect, it } from "vitest";

import {
  choiceBatchingStrategies,
  seekFeedbackStrategies,
} from "@/composables/cartoon/strategyRegistry";
import { zhuyinSymbols } from "@/constants/zhuyinSymbols";
import type {
  ChoiceOptionSegmentData,
  SeekSegment,
} from "@/interfaces/flow";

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

describe("choiceBatchingStrategies (US-080 T07b)", () => {
  function option(id: string): ChoiceOptionSegmentData {
    return { id, kind: "item", itemId: id, name: id, text: id, next: "done" };
  }

  it("all: one batch with every option, in data order", () => {
    const options = [option("a"), option("b"), option("c"), option("d")];
    const strategy = choiceBatchingStrategies["all"];
    expect(strategy.batches).toBe(false);
    expect(strategy.deal(options)).toEqual([options]);
  });

  it("zhuyin-grouped: batches of at most three, every card dealt once, confusables apart", () => {
    const carded = zhuyinSymbols.filter((s) => s.cardKey);
    const options = carded.map((s) => ({
      id: s.glyph,
      kind: "item" as const,
      itemId: s.cardKey!,
      name: s.glyph,
      text: s.glyph,
      next: "done",
    }));
    const strategy = choiceBatchingStrategies["zhuyin-grouped"];
    expect(strategy.batches).toBe(true);
    const dealt = strategy.deal(options);
    const flat = dealt.flat();
    expect(flat).toHaveLength(options.length);
    expect(new Set(flat.map((o) => o.id)).size).toBe(options.length);
    const byGlyph = new Map(zhuyinSymbols.map((s) => [s.glyph, s]));
    for (const batch of dealt) {
      expect(batch.length).toBeLessThanOrEqual(3);
      const glyphs = batch.map((o) => o.id);
      for (const glyph of glyphs) {
        const symbol = byGlyph.get(glyph)!;
        for (const other of glyphs) {
          if (other === glyph) continue;
          expect(symbol.shapeSimilar).not.toContain(other);
          expect(symbol.soundSimilar).not.toContain(other);
        }
      }
    }
  });

  it("zhuyin-grouped: options without a zhuyin card take no part", () => {
    const dealt = choiceBatchingStrategies["zhuyin-grouped"].deal([
      option("oven"),
      option("mixer"),
    ]);
    expect(dealt).toEqual([]);
  });
});
