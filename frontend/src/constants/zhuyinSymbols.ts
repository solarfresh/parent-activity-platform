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
}

const s = (
  glyph: string,
  extra: Partial<Omit<ZhuyinSymbol, "glyph">> = {},
): ZhuyinSymbol => ({ glyph, shapeSimilar: [], soundSimilar: [], ...extra });

export const zhuyinSymbols: ZhuyinSymbol[] = [
  s("ㄅ", { cardKey: "prop-zhuyin-card-cup", shapeSimilar: ["ㄉ"] }),
  s("ㄆ"),
  s("ㄇ", { cardKey: "prop-zhuyin-card-door" }),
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
  s("ㄚ", { cardKey: "prop-zhuyin-card-sprout" }),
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
