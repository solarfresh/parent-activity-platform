import { describe, expect, it } from "vitest";

import { zhuyinSymbols } from "@/constants/zhuyinSymbols";
import {
  dealZhuyinBatches,
  planZhuyinBatches,
} from "@/services/zhuyinBatches";

/** Deterministic rng for deal tests: a small LCG per seed. */
function lcg(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

describe("planZhuyinBatches (US-069 D06)", () => {
  it("deals the trial pool as a single batch of three", () => {
    const pool = zhuyinSymbols.filter((symbol) =>
      ["ㄅ", "ㄇ", "ㄚ"].includes(symbol.glyph),
    );
    const batches = planZhuyinBatches(pool);
    expect(batches).toHaveLength(1);
    expect(batches[0].map((symbol) => symbol.glyph)).toEqual(["ㄅ", "ㄇ", "ㄚ"]);
  });

  it("deals the full 37-card pool into batches with no similar pair sharing one", () => {
    const pool = zhuyinSymbols.filter((symbol) => symbol.cardKey);
    expect(pool).toHaveLength(37);
    const batches = planZhuyinBatches(pool);
    expect(batches.flat()).toHaveLength(37);
    for (const batch of batches) {
      expect(batch.length).toBeLessThanOrEqual(3);
      for (const a of batch) {
        for (const b of batch) {
          if (a === b) continue;
          expect(a.shapeSimilar).not.toContain(b.glyph);
          expect(a.soundSimilar).not.toContain(b.glyph);
        }
      }
    }
  });

  it("never puts shape-similar symbols in one batch", () => {
    const pool = zhuyinSymbols.filter((symbol) =>
      ["ㄅ", "ㄉ", "ㄆ", "ㄇ"].includes(symbol.glyph),
    );
    const batches = planZhuyinBatches(pool);
    for (const batch of batches) {
      const glyphs = batch.map((symbol) => symbol.glyph);
      expect(glyphs.includes("ㄅ") && glyphs.includes("ㄉ")).toBe(false);
    }
    expect(batches.flat()).toHaveLength(4);
  });

  it("never puts sound-similar symbols in one batch", () => {
    const pool = zhuyinSymbols.filter((symbol) =>
      ["ㄋ", "ㄌ", "ㄍ", "ㄎ"].includes(symbol.glyph),
    );
    const batches = planZhuyinBatches(pool);
    for (const batch of batches) {
      const glyphs = batch.map((symbol) => symbol.glyph);
      expect(glyphs.includes("ㄋ") && glyphs.includes("ㄌ")).toBe(false);
    }
  });

  it("caps batches at three", () => {
    const pool = zhuyinSymbols.slice(0, 10);
    for (const batch of planZhuyinBatches(pool)) {
      expect(batch.length).toBeLessThanOrEqual(3);
    }
  });
});

describe("dealZhuyinBatches (US-069 D06 random deal)", () => {
  it("deals every symbol exactly once, in batches of at most three with no similar pair", () => {
    const pool = zhuyinSymbols.filter((symbol) => symbol.cardKey);
    const batches = dealZhuyinBatches(pool, lcg(42));
    expect(batches.flat()).toHaveLength(37);
    expect(new Set(batches.flat().map((s) => s.glyph)).size).toBe(37);
    for (const batch of batches) {
      expect(batch.length).toBeLessThanOrEqual(3);
      for (const a of batch) {
        for (const b of batch) {
          if (a === b) continue;
          expect(a.shapeSimilar).not.toContain(b.glyph);
          expect(a.soundSimilar).not.toContain(b.glyph);
        }
      }
    }
  });

  it("deals a different first batch for a different shuffle", () => {
    const pool = zhuyinSymbols.filter((symbol) => symbol.cardKey);
    const firstA = dealZhuyinBatches(pool, lcg(42))[0].map((s) => s.glyph);
    const firstB = dealZhuyinBatches(pool, lcg(7))[0].map((s) => s.glyph);
    expect(firstA).not.toEqual(firstB);
  });
});
