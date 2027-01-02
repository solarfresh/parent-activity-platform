import { describe, expect, it } from "vitest";

import type { ZhuyinSeekData } from "@/interfaces/zhuyin";
import { revealScaleFor } from "@/services/revealScale";

/**
 * Reveal-scale derivation (A20 / US-109 T03): the scale is the
 * card's hotspot size divided by the glyph's ink size, per axis.
 * The golden table below is the full 37-symbol check: ink boxes
 * measured from the player's font (NotoSansTC-Black, vector
 * outlines through the hhea baseline — the production script
 * ~/workspace/scripts/measure-zhuyin-glyph.py) and hotspots and
 * expected scales taken from the seed as it stood just before
 * this task removed the stored scales. The derivation must
 * reproduce every stored value within the stored values' own
 * two-decimal rounding (0.01); a transcription error anywhere —
 * axis swap, em constant, hotspot axis — fails most of the table
 * at once.
 */

// The em-in-card constants exactly as the production script and
// useSeekSegment derive them: font ratio 0.072 over the card's
// stage height (52% of a 16:9 stage), wide axis times 5/4 for
// the card's 4:5 aspect.
const EM_IN_CARD = {
  height: 0.072 / (0.52 * (9 / 16)),
  width: 0.072 / (0.52 * (9 / 16)) * (5 / 4),
};

const GOLDEN: Array<{
  glyph: string;
  inkW: number;
  inkH: number;
  hotspotW: number;
  hotspotH: number;
  scaleX: number;
  scaleY: number;
}> = [
  { glyph: "ㄅ", inkW: 0.712, inkH: 0.881, hotspotW: 26, hotspotH: 34, scaleX: 1.19, scaleY: 1.57 },
  { glyph: "ㄇ", inkW: 0.756, inkH: 0.801, hotspotW: 54, hotspotH: 58, scaleX: 2.32, scaleY: 2.94 },
  { glyph: "ㄚ", inkW: 0.813, inkH: 0.847, hotspotW: 48, hotspotH: 34, scaleX: 1.92, scaleY: 1.63 },
  { glyph: "ㄆ", inkW: 0.77, inkH: 0.899, hotspotW: 53, hotspotH: 52, scaleX: 2.24, scaleY: 2.35 },
  { glyph: "ㄈ", inkW: 0.805, inkH: 0.789, hotspotW: 36, hotspotH: 29, scaleX: 1.45, scaleY: 1.49 },
  { glyph: "ㄉ", inkW: 0.816, inkH: 0.893, hotspotW: 36, hotspotH: 39, scaleX: 1.43, scaleY: 1.77 },
  { glyph: "ㄊ", inkW: 0.854, inkH: 0.916, hotspotW: 46, hotspotH: 39, scaleX: 1.75, scaleY: 1.73 },
  { glyph: "ㄋ", inkW: 0.765, inkH: 0.8386, hotspotW: 57, hotspotH: 54, scaleX: 2.42, scaleY: 2.62 },
  { glyph: "ㄌ", inkW: 0.842, inkH: 0.893, hotspotW: 58, hotspotH: 49, scaleX: 2.24, scaleY: 2.23 },
  { glyph: "ㄍ", inkW: 0.801, inkH: 0.895, hotspotW: 21, hotspotH: 28, scaleX: 0.85, scaleY: 1.27 },
  { glyph: "ㄎ", inkW: 0.842, inkH: 0.8216, hotspotW: 89, hotspotH: 36, scaleX: 3.44, scaleY: 1.78 },
  { glyph: "ㄏ", inkW: 0.883, inkH: 0.813, hotspotW: 31, hotspotH: 22, scaleX: 1.14, scaleY: 1.1 },
  { glyph: "ㄐ", inkW: 0.637, inkH: 0.873, hotspotW: 31, hotspotH: 32, scaleX: 1.58, scaleY: 1.49 },
  { glyph: "ㄑ", inkW: 0.539, inkH: 0.891, hotspotW: 52, hotspotH: 37, scaleX: 3.14, scaleY: 1.69 },
  { glyph: "ㄒ", inkW: 0.833, inkH: 0.807, hotspotW: 28, hotspotH: 44, scaleX: 1.09, scaleY: 2.21 },
  { glyph: "ㄓ", inkW: 0.874, inkH: 0.831, hotspotW: 38, hotspotH: 36, scaleX: 1.41, scaleY: 1.76 },
  { glyph: "ㄔ", inkW: 0.804, inkH: 0.909, hotspotW: 26, hotspotH: 50, scaleX: 1.05, scaleY: 2.23 },
  { glyph: "ㄕ", inkW: 0.874, inkH: 0.864, hotspotW: 33, hotspotH: 30, scaleX: 1.23, scaleY: 1.41 },
  { glyph: "ㄖ", inkW: 0.812, inkH: 0.835, hotspotW: 52, hotspotH: 52, scaleX: 2.08, scaleY: 2.53 },
  { glyph: "ㄗ", inkW: 0.798, inkH: 0.81, hotspotW: 35, hotspotH: 26, scaleX: 1.43, scaleY: 1.3 },
  { glyph: "ㄘ", inkW: 0.86, inkH: 0.909, hotspotW: 52, hotspotH: 42, scaleX: 1.97, scaleY: 1.88 },
  { glyph: "ㄙ", inkW: 0.851, inkH: 0.857, hotspotW: 48, hotspotH: 39, scaleX: 1.83, scaleY: 1.85 },
  { glyph: "ㄛ", inkW: 0.801, inkH: 0.752, hotspotW: 35, hotspotH: 26, scaleX: 1.42, scaleY: 1.4 },
  { glyph: "ㄜ", inkW: 0.82, inkH: 0.826, hotspotW: 43, hotspotH: 47, scaleX: 1.7, scaleY: 2.31 },
  { glyph: "ㄝ", inkW: 0.869, inkH: 0.833, hotspotW: 28, hotspotH: 47, scaleX: 1.05, scaleY: 2.29 },
  { glyph: "ㄞ", inkW: 0.848, inkH: 0.847, hotspotW: 25, hotspotH: 18, scaleX: 0.96, scaleY: 0.86 },
  { glyph: "ㄟ", inkW: 0.847, inkH: 0.791, hotspotW: 36, hotspotH: 12, scaleX: 1.38, scaleY: 0.62 },
  { glyph: "ㄠ", inkW: 0.826, inkH: 0.899, hotspotW: 25, hotspotH: 29, scaleX: 0.98, scaleY: 1.31 },
  { glyph: "ㄡ", inkW: 0.83, inkH: 0.816, hotspotW: 29, hotspotH: 34, scaleX: 1.14, scaleY: 1.69 },
  { glyph: "ㄢ", inkW: 0.775, inkH: 0.843, hotspotW: 41, hotspotH: 25, scaleX: 1.72, scaleY: 1.2 },
  { glyph: "ㄣ", inkW: 0.791, inkH: 0.873, hotspotW: 36, hotspotH: 33, scaleX: 1.48, scaleY: 1.54 },
  { glyph: "ㄤ", inkW: 0.893, inkH: 0.876, hotspotW: 40, hotspotH: 32, scaleX: 1.46, scaleY: 1.48 },
  { glyph: "ㄥ", inkW: 0.831, inkH: 0.829, hotspotW: 45, hotspotH: 26, scaleX: 1.76, scaleY: 1.27 },
  { glyph: "ㄦ", inkW: 0.907, inkH: 0.867, hotspotW: 35, hotspotH: 35, scaleX: 1.25, scaleY: 1.64 },
  { glyph: "ㄧ", inkW: 0.775, inkH: 0.16, hotspotW: 76, hotspotH: 18, scaleX: 3.19, scaleY: 4.57 },
  { glyph: "ㄨ", inkW: 0.843, inkH: 0.86, hotspotW: 72, hotspotH: 41, scaleX: 2.78, scaleY: 1.94 },
  { glyph: "ㄩ", inkW: 0.789, inkH: 0.838, hotspotW: 61, hotspotH: 49, scaleX: 2.51, scaleY: 2.38 },
];

function seekData(
  hotspotW: number,
  hotspotH: number,
  overrides: Partial<ZhuyinSeekData> = {},
): ZhuyinSeekData {
  return {
    anchorWord: "杯子",
    hotspot: { x: 50, y: 50, w: hotspotW, h: hotspotH },
    reveal: { x: 50, y: 50 },
    reaction: "dialogue-r",
    intro: "dialogue-i",
    found: "dialogue-f",
    guide: "dialogue-g",
    symbolAudio: "symbol",
    ...overrides,
  };
}

describe("revealScaleFor", () => {
  it("reproduces every stored scale from ink and hotspot (37 symbols)", () => {
    for (const row of GOLDEN) {
      const derived = revealScaleFor(
        seekData(row.hotspotW, row.hotspotH),
        { width: row.inkW, height: row.inkH },
        EM_IN_CARD,
      );
      expect(Math.abs(derived.scaleX - row.scaleX), row.glyph).toBeLessThanOrEqual(0.01);
      expect(Math.abs(derived.scaleY - row.scaleY), row.glyph).toBeLessThanOrEqual(0.01);
    }
  });

  it("a stored override wins for its axis, the other axis still derives", () => {
    const derived = revealScaleFor(
      seekData(26, 34, { revealScaleX: 9 }),
      { width: 0.712, height: 0.881 },
      EM_IN_CARD,
    );
    expect(derived.scaleX).toBe(9);
    expect(Math.abs(derived.scaleY - 1.57)).toBeLessThanOrEqual(0.01);
  });

  it("stored overrides on both axes pass through untouched", () => {
    const derived = revealScaleFor(
      seekData(26, 34, { revealScaleX: 2, revealScaleY: 3 }),
      { width: 0.5, height: 0.5 },
      EM_IN_CARD,
    );
    expect(derived).toEqual({ scaleX: 2, scaleY: 3 });
  });
});
