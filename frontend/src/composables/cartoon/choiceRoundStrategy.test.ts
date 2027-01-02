import { describe, expect, it } from "vitest";

import { choiceRoundStrategies } from "@/composables/cartoon/strategyRegistry";
import { zhuyinSymbols } from "@/__tests__/seedCatalog";
import type {
  ChoiceOptionSegmentData,
  ChoiceSegment,
} from "@/interfaces/flow";

/**
 * Round strategies (US-069 S4 T06): the decisions are pure —
 * given a dealt batch and an rng, the same target comes back;
 * the lines come from the seed catalog's teaching data through
 * the production derivation paths, so these tests run against
 * the real seed (seedCatalog) rather than a copied fixture.
 */

const strategy = choiceRoundStrategies["zhuyin-listen"];

function segment(): ChoiceSegment {
  return {
    id: "s4-pick",
    type: "choice",
    speaker: "character-mimi",
    prompt: "聽好喔。",
    recordAs: "symbol",
    batchingStrategy: "zhuyin-grouped",
    inSegmentAnswering: {},
    roundStrategy: "zhuyin-listen",
    options: [],
  };
}

function option(glyph: string): ChoiceOptionSegmentData {
  return {
    id: `opt-${glyph}`,
    kind: "item",
    itemId: `card-${glyph}`,
    name: glyph,
    text: glyph,
    next: "s4-done",
  } as ChoiceOptionSegmentData;
}

const batch = [option("ㄅ"), option("ㄆ"), option("ㄇ")];

describe("choiceRoundStrategies zhuyin-listen (US-069 S4 T06)", () => {
  it("pickTarget: rng at 0 picks the first option, near 1 the last", () => {
    expect(strategy.pickTarget(batch, () => 0).id).toBe("opt-ㄅ");
    expect(strategy.pickTarget(batch, () => 0.999).id).toBe("opt-ㄇ");
  });

  it("pickTarget: the same rng sequence gives the same target", () => {
    const sequence = [0.42, 0.42];
    const rng = () => sequence.shift() ?? 0;
    const first = strategy.pickTarget(batch, rng).id;
    const second = strategy.pickTarget(batch, () => 0.42).id;
    expect(first).toBe(second);
  });

  it("pickTarget: an empty batch is a loud error", () => {
    expect(() => strategy.pickTarget([], () => 0)).toThrow(/empty batch/);
  });

  it("promptRecordingKey: returns the symbol's established unit sound", () => {
    expect(strategy.promptRecordingKey(segment(), option("ㄅ"))).toBe(
      "mimi-zhuyin-symbol-b",
    );
  });

  it("promptRecordingKey: an option whose text is not a glyph throws naming it", () => {
    expect(() =>
      strategy.promptRecordingKey(segment(), option("X")),
    ).toThrow(/opt-X/);
  });

  it("wrongLine: returns the target symbol's hint line in full", () => {
    const line = strategy.wrongLine(segment(), option("ㄅ"));
    expect(line.text).toBe(
      "再聽一次。仔細看——先直直往下一點點，再平平往右，彎出一個肚子。",
    );
    expect(line.speakerId).toBe("character-mimi");
    // The hint recordings are produced with the S4 lines (T03);
    // until then the dialogue item carries no audio and the
    // strategy reports that as-is.
    expect(line.audioUrl).toBeNull();
  });

  it("correctLine: derives the fixed pattern line for the target glyph", () => {
    const line = strategy.correctLine(segment(), option("ㄆ"));
    expect(line.text).toBe("找到了！這就是ㄆ。");
    expect(line.speakerId).toBe("character-mimi");
    expect(line.audioKey).toBeUndefined();
  });

  it("the seed's 37 symbols all carry a hint key after derivation", () => {
    expect(zhuyinSymbols).toHaveLength(37);
    for (const symbol of zhuyinSymbols) {
      expect(symbol.hint, `glyph ${symbol.glyph}`).toBeTruthy();
    }
    expect(zhuyinSymbols.find((s) => s.glyph === "ㄅ")?.hint).toBe(
      "dialogue-mimi-hint-cup",
    );
  });
});
