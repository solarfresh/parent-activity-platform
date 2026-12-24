/**
 * The 37 zhuyin symbols in standard order, with the teaching data
 * the pick-a-symbol scene needs (US-069 D06/D12): which anchor
 * card a symbol has, and which symbols are shape- or sound-similar
 * so a reshuffle batch never mixes confusables together.
 *
 * This is curriculum reference data, not app configuration. Only
 * symbols whose anchor card exists carry a cardKey; the parent
 * picker lists every glyph regardless (owner decision 2026-12-23:
 * the full list ships now, trial data fills in behind it).
 * Similarity sets are a first teaching pass and are expected to be
 * reviewed with the design room as more symbols land.
 */
export interface ZhuyinSymbol {
  glyph: string;
  /** Vocabulary key of the symbol's anchor card, when it exists. */
  cardKey?: string;
  /** Glyphs too shape-similar to share a batch with this one. */
  shapeSimilar: string[];
  /** Glyphs too sound-similar to share a batch with this one. */
  soundSimilar: string[];
  /** S3 seek-the-symbol teaching data (US-069), when the symbol's
   *  anchor artwork has been measured and its lines recorded. */
  seek?: ZhuyinSeekData;
}

/** Teaching data for the S3 seek segment: the anchor word, where
 *  the symbol hides in the anchor artwork, and the per-symbol
 *  recordings. The hotspot and reveal point are properties of the
 *  artwork, so they live with the symbol, not in any one script;
 *  coordinates are percent of the card (x/y the hotspot's top-left,
 *  reveal the point the floated glyph centres on). The reaction
 *  line is per-symbol content — Mimi reacts to the anchor object
 *  itself — written and recorded symbol by symbol, never templated
 *  (design decision 2026-12-24). The plain card key names the
 *  corner-free variant of the card artwork registered in
 *  layerPictures: in S3 the glyph card is the only symbol
 *  reference, so the image card hides its corner index. */
export interface ZhuyinSeekData {
  word: string;
  hotspot: { x: number; y: number; w: number; h: number };
  reveal: { x: number; y: number };
  /** Optional stretch for the revealed glyph, for anchor parts
   *  whose shape differs from the glyph's natural proportions
   *  (the cup handle for ㄅ, the whole door outline for ㄇ);
   *  1 or omitted is natural. Values are computed from the
   *  font's ink box (see measure-zhuyin-glyph.py) so the ink,
   *  not the em box, fills the hotspot. */
  revealScaleX?: number;
  revealScaleY?: number;
  plainCardKey: string;
  reactionText: string;
  reactionAudio: string;
  introAudio: string;
  foundAudio: string;
  guideAudio: string;
  symbolAudio: string;
}

const s = (
  glyph: string,
  extra: Partial<Omit<ZhuyinSymbol, "glyph">> = {},
): ZhuyinSymbol => ({ glyph, shapeSimilar: [], soundSimilar: [], ...extra });

export const zhuyinSymbols: ZhuyinSymbol[] = [
  s("ㄅ", {
    cardKey: "prop-zhuyin-card-cup",
    shapeSimilar: ["ㄉ"],
    seek: {
      word: "杯子",
      hotspot: { x: 64, y: 36, w: 26, h: 34 },
      reveal: { x: 77, y: 47 },
      revealScaleY: 1.83,
      plainCardKey: "prop-zhuyin-card-cup-plain",
      reactionText: "哇！杯子！這是我最喜歡的杯子！",
      reactionAudio: "mimi-courtyard-seek-cup-reaction",
      introAudio: "mimi-courtyard-seek-cup-intro",
      foundAudio: "mimi-courtyard-seek-cup-found",
      guideAudio: "buzto-courtyard-seek-cup-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-b",
    },
  }),
  s("ㄆ"),
  s("ㄇ", {
    cardKey: "prop-zhuyin-card-door",
    seek: {
      word: "門",
      hotspot: { x: 23, y: 29, w: 54, h: 58 },
      reveal: { x: 50, y: 43 },
      revealScaleX: 3.16,
      revealScaleY: 3.58,
      plainCardKey: "prop-zhuyin-card-door-plain",
      reactionText: "門！是我每天上學會經過的門！",
      reactionAudio: "mimi-courtyard-seek-door-reaction",
      introAudio: "mimi-courtyard-seek-door-intro",
      foundAudio: "mimi-courtyard-seek-door-found",
      guideAudio: "buzto-courtyard-seek-door-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-m",
    },
  }),
  s("ㄈ"),
  s("ㄉ", { shapeSimilar: ["ㄅ"] }),
  s("ㄊ"),
  s("ㄋ", { soundSimilar: ["ㄌ"] }),
  s("ㄌ", { soundSimilar: ["ㄋ"] }),
  s("ㄍ"),
  s("ㄎ"),
  s("ㄏ"),
  s("ㄐ", { soundSimilar: ["ㄑ"] }),
  s("ㄑ", { soundSimilar: ["ㄐ"] }),
  s("ㄒ"),
  s("ㄓ", { soundSimilar: ["ㄗ"] }),
  s("ㄔ", { soundSimilar: ["ㄘ"] }),
  s("ㄕ", { soundSimilar: ["ㄙ"] }),
  s("ㄖ"),
  s("ㄗ", { soundSimilar: ["ㄓ"] }),
  s("ㄘ", { soundSimilar: ["ㄔ"] }),
  s("ㄙ", { soundSimilar: ["ㄕ"] }),
  s("ㄚ", {
    cardKey: "prop-zhuyin-card-sprout",
    seek: {
      word: "芽",
      hotspot: { x: 26, y: 30, w: 48, h: 34 },
      reveal: { x: 50, y: 40 },
      revealScaleX: 1.3,
      revealScaleY: 1.3,
      plainCardKey: "prop-zhuyin-card-sprout-plain",
      reactionText: "芽！是我種的小芽，它長大了！",
      reactionAudio: "mimi-courtyard-seek-sprout-reaction",
      introAudio: "mimi-courtyard-seek-sprout-intro",
      foundAudio: "mimi-courtyard-seek-sprout-found",
      guideAudio: "buzto-courtyard-seek-sprout-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-a",
    },
  }),
  s("ㄛ"),
  s("ㄜ"),
  s("ㄝ"),
  s("ㄞ"),
  s("ㄟ"),
  s("ㄠ"),
  s("ㄡ"),
  s("ㄢ", { soundSimilar: ["ㄤ"] }),
  s("ㄣ", { soundSimilar: ["ㄥ"] }),
  s("ㄤ", { soundSimilar: ["ㄢ"] }),
  s("ㄥ", { soundSimilar: ["ㄣ"] }),
  s("ㄦ"),
  s("ㄧ"),
  s("ㄨ"),
  s("ㄩ"),
];

export const zhuyinSymbolByGlyph = new Map(
  zhuyinSymbols.map((symbol) => [symbol.glyph, symbol]),
);

export const zhuyinSymbolByCardKey = new Map(
  zhuyinSymbols
    .filter((symbol) => symbol.cardKey)
    .map((symbol) => [symbol.cardKey as string, symbol]),
);
