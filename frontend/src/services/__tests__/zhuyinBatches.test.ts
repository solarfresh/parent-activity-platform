import { describe, expect, it } from "vitest";

import { zhuyinSymbols } from "@/constants/zhuyinSymbols";
import { planZhuyinBatches } from "@/services/zhuyinBatches";

describe("planZhuyinBatches (US-069 D06)", () => {
  it("deals the trial pool as a single batch of three", () => {
    const pool = zhuyinSymbols.filter((symbol) => symbol.cardKey);
    const batches = planZhuyinBatches(pool);
    expect(batches).toHaveLength(1);
    expect(batches[0].map((symbol) => symbol.glyph)).toEqual(["ㄅ", "ㄇ", "ㄚ"]);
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
