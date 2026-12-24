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
  s("ㄆ", {
    cardKey: "prop-zhuyin-card-grandma",
    seek: {
      word: "婆婆",
      hotspot: { x: 23, y: 33, w: 53, h: 52 },
      reveal: { x: 50, y: 50 },
      revealScaleX: 3.04,
      revealScaleY: 2.8,
      plainCardKey: "prop-zhuyin-card-grandma-plain",
      reactionText: "婆婆！婆婆騎著掃把，飛得好高！",
      reactionAudio: "mimi-courtyard-seek-grandma-reaction",
      introAudio: "mimi-courtyard-seek-grandma-intro",
      foundAudio: "mimi-courtyard-seek-grandma-found",
      guideAudio: "buzto-courtyard-seek-grandma-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-p",
    },
  }),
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
  s("ㄈ", {
    cardKey: "prop-zhuyin-card-spilled-cup",
    seek: {
      word: "水杯",
      hotspot: { x: 11, y: 49, w: 36, h: 29 },
      reveal: { x: 28, y: 57 },
      revealScaleX: 1.96,
      revealScaleY: 1.82,
      plainCardKey: "prop-zhuyin-card-spilled-cup-plain",
      reactionText: "啊！水杯打翻了，水流出來了！",
      reactionAudio: "mimi-courtyard-seek-spilled-cup-reaction",
      introAudio: "mimi-courtyard-seek-spilled-cup-intro",
      foundAudio: "mimi-courtyard-seek-spilled-cup-found",
      guideAudio: "buzto-courtyard-seek-spilled-cup-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-f",
    },
  }),
  s("ㄉ", {
    cardKey: "prop-zhuyin-card-knife",
    seek: {
      word: "刀",
      hotspot: { x: 27, y: 25, w: 41, h: 59 },
      reveal: { x: 49, y: 46 },
      revealScaleX: 2.06,
      revealScaleY: 3.17,
      plainCardKey: "prop-zhuyin-card-knife-plain",
      reactionText: "刀子！切水果的刀子，亮亮的！",
      reactionAudio: "mimi-courtyard-seek-knife-reaction",
      introAudio: "mimi-courtyard-seek-knife-intro",
      foundAudio: "mimi-courtyard-seek-knife-found",
      guideAudio: "buzto-courtyard-seek-knife-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-d",
    }, shapeSimilar: ["ㄅ"] }),
  s("ㄊ", {
    cardKey: "prop-zhuyin-card-soccer",
    seek: {
      word: "足球",
      hotspot: { x: 27, y: 33, w: 46, h: 51 },
      reveal: { x: 50, y: 49 },
      revealScaleX: 2.06,
      revealScaleY: 2.85,
      plainCardKey: "prop-zhuyin-card-soccer-plain",
      reactionText: "足球！我踢一下，它就滾好遠！",
      reactionAudio: "mimi-courtyard-seek-soccer-reaction",
      introAudio: "mimi-courtyard-seek-soccer-intro",
      foundAudio: "mimi-courtyard-seek-soccer-found",
      guideAudio: "buzto-courtyard-seek-soccer-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-t",
    },
  }),
  s("ㄋ", {
    cardKey: "prop-zhuyin-card-bird",
    seek: {
      word: "鳥",
      hotspot: { x: 12, y: 29, w: 57, h: 54 },
      reveal: { x: 40, y: 44 },
      revealScaleX: 3.39,
      revealScaleY: 3.08,
      plainCardKey: "prop-zhuyin-card-bird-plain",
      reactionText: "小鳥！它每天都在大樹上唱歌！",
      reactionAudio: "mimi-courtyard-seek-bird-reaction",
      introAudio: "mimi-courtyard-seek-bird-intro",
      foundAudio: "mimi-courtyard-seek-bird-found",
      guideAudio: "buzto-courtyard-seek-bird-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-n",
    }, soundSimilar: ["ㄌ"] }),
  s("ㄌ", {
    cardKey: "prop-zhuyin-card-moose",
    seek: {
      word: "麋鹿",
      hotspot: { x: 17, y: 38, w: 58, h: 49 },
      reveal: { x: 47, y: 54 },
      revealScaleX: 3.11,
      revealScaleY: 2.64,
      plainCardKey: "prop-zhuyin-card-moose-plain",
      reactionText: "麋鹿！它的角好大，像樹枝一樣！",
      reactionAudio: "mimi-courtyard-seek-moose-reaction",
      introAudio: "mimi-courtyard-seek-moose-intro",
      foundAudio: "mimi-courtyard-seek-moose-found",
      guideAudio: "buzto-courtyard-seek-moose-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-l",
    }, soundSimilar: ["ㄋ"] }),
  s("ㄍ", {
    cardKey: "prop-zhuyin-card-drum",
    seek: {
      word: "鼓",
      hotspot: { x: 41, y: 29, w: 21, h: 28 },
      reveal: { x: 52, y: 38 },
      revealScaleX: 1.33,
      revealScaleY: 1.58,
      plainCardKey: "prop-zhuyin-card-drum-plain",
      reactionText: "鼓！咚咚咚，我最喜歡敲鼓了！",
      reactionAudio: "mimi-courtyard-seek-drum-reaction",
      introAudio: "mimi-courtyard-seek-drum-intro",
      foundAudio: "mimi-courtyard-seek-drum-found",
      guideAudio: "buzto-courtyard-seek-drum-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-g",
    },
  }),
  s("ㄎ", {
    cardKey: "prop-zhuyin-card-binoculars",
    seek: {
      word: "望遠鏡",
      hotspot: { x: 4, y: 43, w: 89, h: 36 },
      reveal: { x: 49, y: 53 },
      revealScaleX: 4.23,
      revealScaleY: 2.13,
      plainCardKey: "prop-zhuyin-card-binoculars-plain",
      reactionText: "望遠鏡！可以看好遠好遠！",
      reactionAudio: "mimi-courtyard-seek-binoculars-reaction",
      introAudio: "mimi-courtyard-seek-binoculars-intro",
      foundAudio: "mimi-courtyard-seek-binoculars-found",
      guideAudio: "buzto-courtyard-seek-binoculars-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-k",
    },
  }),
  s("ㄏ", {
    cardKey: "prop-zhuyin-card-bubble-tea",
    seek: {
      word: "珍珠奶茶",
      hotspot: { x: 39, y: 36, w: 25, h: 19 },
      reveal: { x: 53, y: 41 },
      revealScaleX: 1.14,
      revealScaleY: 1.1,
      plainCardKey: "prop-zhuyin-card-bubble-tea-plain",
      reactionText: "珍珠奶茶！用吸管吸，珍珠就跑上來了！",
      reactionAudio: "mimi-courtyard-seek-bubble-tea-reaction",
      introAudio: "mimi-courtyard-seek-bubble-tea-intro",
      foundAudio: "mimi-courtyard-seek-bubble-tea-found",
      guideAudio: "buzto-courtyard-seek-bubble-tea-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-h",
    },
  }),
  s("ㄐ", {
    cardKey: "prop-zhuyin-card-muscle",
    seek: {
      word: "肌肉",
      hotspot: { x: 26, y: 29, w: 48, h: 57 },
      reveal: { x: 53, y: 47 },
      revealScaleX: 3.91,
      revealScaleY: 2.95,
      plainCardKey: "prop-zhuyin-card-muscle-plain",
      reactionText: "肌肉！他在秀肌肉，我也來秀一下！",
      reactionAudio: "mimi-courtyard-seek-muscle-reaction",
      introAudio: "mimi-courtyard-seek-muscle-intro",
      foundAudio: "mimi-courtyard-seek-muscle-found",
      guideAudio: "buzto-courtyard-seek-muscle-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-j",
    }, soundSimilar: ["ㄑ"] }),
  s("ㄑ", {
    cardKey: "prop-zhuyin-card-penguin",
    seek: {
      word: "企鵝",
      hotspot: { x: 10, y: 35, w: 52, h: 37 },
      reveal: { x: 40, y: 47 },
      revealScaleX: 4.19,
      revealScaleY: 2.01,
      plainCardKey: "prop-zhuyin-card-penguin-plain",
      reactionText: "企鵝！它的嘴巴尖尖的！",
      reactionAudio: "mimi-courtyard-seek-penguin-reaction",
      introAudio: "mimi-courtyard-seek-penguin-intro",
      foundAudio: "mimi-courtyard-seek-penguin-found",
      guideAudio: "buzto-courtyard-seek-penguin-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-q",
    }, soundSimilar: ["ㄐ"] }),
  s("ㄒ", {
    cardKey: "prop-zhuyin-card-vacuum",
    seek: {
      word: "吸塵器",
      hotspot: { x: 34, y: 36, w: 33, h: 36 },
      reveal: { x: 51, y: 45 },
      revealScaleX: 1.53,
      revealScaleY: 2.09,
      plainCardKey: "prop-zhuyin-card-vacuum-plain",
      reactionText: "吸塵器！灰塵都被它吸走了！",
      reactionAudio: "mimi-courtyard-seek-vacuum-reaction",
      introAudio: "mimi-courtyard-seek-vacuum-intro",
      foundAudio: "mimi-courtyard-seek-vacuum-found",
      guideAudio: "buzto-courtyard-seek-vacuum-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-x",
    },
  }),
  s("ㄓ", {
    cardKey: "prop-zhuyin-card-cactus",
    seek: {
      word: "仙人掌",
      hotspot: { x: 38, y: 42, w: 28, h: 22 },
      reveal: { x: 52, y: 50 },
      revealScaleX: 1.27,
      revealScaleY: 1.3,
      plainCardKey: "prop-zhuyin-card-cactus-plain",
      reactionText: "仙人掌！它住在沙漠，身上刺刺的！",
      reactionAudio: "mimi-courtyard-seek-cactus-reaction",
      introAudio: "mimi-courtyard-seek-cactus-intro",
      foundAudio: "mimi-courtyard-seek-cactus-found",
      guideAudio: "buzto-courtyard-seek-cactus-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-zh",
    }, soundSimilar: ["ㄗ"] }),
  s("ㄔ", {
    cardKey: "prop-zhuyin-card-singing",
    seek: {
      word: "唱歌",
      hotspot: { x: 34, y: 25, w: 26, h: 50 },
      reveal: { x: 49, y: 41 },
      revealScaleX: 1.7,
      revealScaleY: 2.58,
      plainCardKey: "prop-zhuyin-card-singing-plain",
      reactionText: "唱歌！他拿著麥克風，我也會唱！",
      reactionAudio: "mimi-courtyard-seek-singing-reaction",
      introAudio: "mimi-courtyard-seek-singing-intro",
      foundAudio: "mimi-courtyard-seek-singing-found",
      guideAudio: "buzto-courtyard-seek-singing-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-ch",
    }, soundSimilar: ["ㄘ"] }),
  s("ㄕ", {
    cardKey: "prop-zhuyin-card-snake",
    seek: {
      word: "蛇",
      hotspot: { x: 36, y: 39, w: 33, h: 22 },
      reveal: { x: 55, y: 45 },
      revealScaleX: 1.66,
      revealScaleY: 1.22,
      plainCardKey: "prop-zhuyin-card-snake-plain",
      reactionText: "蛇！它爬起來扭來扭去的！",
      reactionAudio: "mimi-courtyard-seek-snake-reaction",
      introAudio: "mimi-courtyard-seek-snake-intro",
      foundAudio: "mimi-courtyard-seek-snake-found",
      guideAudio: "buzto-courtyard-seek-snake-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-sh",
    }, soundSimilar: ["ㄙ"] }),
  s("ㄖ", {
    cardKey: "prop-zhuyin-card-calendar",
    seek: {
      word: "日曆",
      hotspot: { x: 25, y: 43, w: 38, h: 33 },
      reveal: { x: 44, y: 52 },
      revealScaleX: 2.51,
      revealScaleY: 1.9,
      plainCardKey: "prop-zhuyin-card-calendar-plain",
      reactionText: "日曆！上面記著我的生日！",
      reactionAudio: "mimi-courtyard-seek-calendar-reaction",
      introAudio: "mimi-courtyard-seek-calendar-intro",
      foundAudio: "mimi-courtyard-seek-calendar-found",
      guideAudio: "buzto-courtyard-seek-calendar-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-r",
    },
  }),
  s("ㄗ", {
    cardKey: "prop-zhuyin-card-thumbs-up",
    seek: {
      word: "讚",
      hotspot: { x: 30, y: 29, w: 26, h: 27 },
      reveal: { x: 42, y: 36 },
      revealScaleX: 1.45,
      revealScaleY: 1.56,
      plainCardKey: "prop-zhuyin-card-thumbs-up-plain",
      reactionText: "讚！他比讚，說我好棒！",
      reactionAudio: "mimi-courtyard-seek-thumbs-up-reaction",
      introAudio: "mimi-courtyard-seek-thumbs-up-intro",
      foundAudio: "mimi-courtyard-seek-thumbs-up-found",
      guideAudio: "buzto-courtyard-seek-thumbs-up-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-z",
    }, soundSimilar: ["ㄓ"] }),
  s("ㄘ", {
    cardKey: "prop-zhuyin-card-strawberry",
    seek: {
      word: "草莓",
      hotspot: { x: 34, y: 38, w: 31, h: 42 },
      reveal: { x: 50, y: 53 },
      revealScaleX: 1.32,
      revealScaleY: 2.2,
      plainCardKey: "prop-zhuyin-card-strawberry-plain",
      reactionText: "草莓！紅通通，聞起來香香的！",
      reactionAudio: "mimi-courtyard-seek-strawberry-reaction",
      introAudio: "mimi-courtyard-seek-strawberry-intro",
      foundAudio: "mimi-courtyard-seek-strawberry-found",
      guideAudio: "buzto-courtyard-seek-strawberry-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-c",
    }, soundSimilar: ["ㄔ"] }),
  s("ㄙ", {
    cardKey: "prop-zhuyin-card-umbrella",
    seek: {
      word: "傘",
      hotspot: { x: 39, y: 39, w: 26, h: 34 },
      reveal: { x: 52, y: 50 },
      revealScaleX: 1.31,
      revealScaleY: 1.95,
      plainCardKey: "prop-zhuyin-card-umbrella-plain",
      reactionText: "雨傘！下雨的時候它保護我！",
      reactionAudio: "mimi-courtyard-seek-umbrella-reaction",
      introAudio: "mimi-courtyard-seek-umbrella-intro",
      foundAudio: "mimi-courtyard-seek-umbrella-found",
      guideAudio: "buzto-courtyard-seek-umbrella-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-s",
    }, soundSimilar: ["ㄕ"] }),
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
  s("ㄛ", {
    cardKey: "prop-zhuyin-card-nest",
    seek: {
      word: "鳥窩",
      hotspot: { x: 31, y: 43, w: 37, h: 30 },
      reveal: { x: 51, y: 52 },
      revealScaleX: 1.75,
      revealScaleY: 2.0,
      plainCardKey: "prop-zhuyin-card-nest-plain",
      reactionText: "鳥窩！是小鳥在樹上的家！",
      reactionAudio: "mimi-courtyard-seek-nest-reaction",
      introAudio: "mimi-courtyard-seek-nest-intro",
      foundAudio: "mimi-courtyard-seek-nest-found",
      guideAudio: "buzto-courtyard-seek-nest-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-o",
    },
  }),
  s("ㄜ", {
    cardKey: "prop-zhuyin-card-goose",
    seek: {
      word: "鵝",
      hotspot: { x: 28, y: 40, w: 43, h: 47 },
      reveal: { x: 51, y: 57 },
      revealScaleX: 1.98,
      revealScaleY: 2.71,
      plainCardKey: "prop-zhuyin-card-goose-plain",
      reactionText: "鵝！它張開翅膀，我也要飛高高！",
      reactionAudio: "mimi-courtyard-seek-goose-reaction",
      introAudio: "mimi-courtyard-seek-goose-intro",
      foundAudio: "mimi-courtyard-seek-goose-found",
      guideAudio: "buzto-courtyard-seek-goose-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-e",
    },
  }),
  s("ㄝ", {
    cardKey: "prop-zhuyin-card-shoe",
    seek: {
      word: "鞋",
      hotspot: { x: 20, y: 40, w: 56, h: 35 },
      reveal: { x: 48, y: 53 },
      revealScaleX: 2.49,
      revealScaleY: 2.02,
      plainCardKey: "prop-zhuyin-card-shoe-plain",
      reactionText: "鞋子！穿上它跑起來快快的！",
      reactionAudio: "mimi-courtyard-seek-shoe-reaction",
      introAudio: "mimi-courtyard-seek-shoe-intro",
      foundAudio: "mimi-courtyard-seek-shoe-found",
      guideAudio: "buzto-courtyard-seek-shoe-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-ye",
    },
  }),
  s("ㄞ", {
    cardKey: "prop-zhuyin-card-praying",
    seek: {
      word: "拜拜",
      hotspot: { x: 34, y: 64, w: 18, h: 18 },
      reveal: { x: 43, y: 69 },
      revealScaleX: 0.87,
      revealScaleY: 1.05,
      plainCardKey: "prop-zhuyin-card-praying-plain",
      reactionText: "拜拜！老爺爺跪著拜拜，我也要學！",
      reactionAudio: "mimi-courtyard-seek-praying-reaction",
      introAudio: "mimi-courtyard-seek-praying-intro",
      foundAudio: "mimi-courtyard-seek-praying-found",
      guideAudio: "buzto-courtyard-seek-praying-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-ai",
    },
  }),
  s("ㄟ", {
    cardKey: "prop-zhuyin-card-fishtail",
    seek: {
      word: "魚尾",
      hotspot: { x: 13, y: 60, w: 67, h: 22 },
      reveal: { x: 40, y: 67 },
      revealScaleX: 3.6,
      revealScaleY: 1.25,
      plainCardKey: "prop-zhuyin-card-fishtail-plain",
      reactionText: "魚的尾巴！游水的時候擺來擺去！",
      reactionAudio: "mimi-courtyard-seek-fishtail-reaction",
      introAudio: "mimi-courtyard-seek-fishtail-intro",
      foundAudio: "mimi-courtyard-seek-fishtail-found",
      guideAudio: "buzto-courtyard-seek-fishtail-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-ei",
    },
  }),
  s("ㄠ", {
    cardKey: "prop-zhuyin-card-waist",
    seek: {
      word: "插腰",
      hotspot: { x: 33, y: 40, w: 25, h: 36 },
      reveal: { x: 45, y: 53 },
      revealScaleX: 1.49,
      revealScaleY: 1.92,
      plainCardKey: "prop-zhuyin-card-waist-plain",
      reactionText: "插腰！一手插腰，一手舉高高，我也來！",
      reactionAudio: "mimi-courtyard-seek-waist-reaction",
      introAudio: "mimi-courtyard-seek-waist-intro",
      foundAudio: "mimi-courtyard-seek-waist-found",
      guideAudio: "buzto-courtyard-seek-waist-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-ao",
    },
  }),
  s("ㄡ", {
    cardKey: "prop-zhuyin-card-hand",
    seek: {
      word: "手",
      hotspot: { x: 30, y: 58, w: 43, h: 19 },
      reveal: { x: 53, y: 64 },
      revealScaleX: 2.32,
      revealScaleY: 1.15,
      plainCardKey: "prop-zhuyin-card-hand-plain",
      reactionText: "手！拍拍手，我們一起拍手！",
      reactionAudio: "mimi-courtyard-seek-hand-reaction",
      introAudio: "mimi-courtyard-seek-hand-intro",
      foundAudio: "mimi-courtyard-seek-hand-found",
      guideAudio: "buzto-courtyard-seek-hand-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-ou",
    },
  }),
  s("ㄢ", {
    cardKey: "prop-zhuyin-card-helmet",
    seek: {
      word: "安全帽",
      hotspot: { x: 13, y: 39, w: 51, h: 44 },
      reveal: { x: 39, y: 50 },
      revealScaleX: 2.75,
      revealScaleY: 2.5,
      plainCardKey: "prop-zhuyin-card-helmet-plain",
      reactionText: "安全帽！戴起來保護我的頭！",
      reactionAudio: "mimi-courtyard-seek-helmet-reaction",
      introAudio: "mimi-courtyard-seek-helmet-intro",
      foundAudio: "mimi-courtyard-seek-helmet-found",
      guideAudio: "buzto-courtyard-seek-helmet-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-an",
    }, soundSimilar: ["ㄤ"] }),
  s("ㄣ", {
    cardKey: "prop-zhuyin-card-stretch",
    seek: {
      word: "伸展",
      hotspot: { x: 40, y: 50, w: 36, h: 33 },
      reveal: { x: 59, y: 61 },
      revealScaleX: 2.15,
      revealScaleY: 1.72,
      plainCardKey: "prop-zhuyin-card-stretch-plain",
      reactionText: "伸展！把手腳伸得長長的，好舒服！",
      reactionAudio: "mimi-courtyard-seek-stretch-reaction",
      introAudio: "mimi-courtyard-seek-stretch-intro",
      foundAudio: "mimi-courtyard-seek-stretch-found",
      guideAudio: "buzto-courtyard-seek-stretch-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-en",
    }, soundSimilar: ["ㄥ"] }),
  s("ㄤ", {
    cardKey: "prop-zhuyin-card-starfruit",
    seek: {
      word: "楊桃",
      hotspot: { x: 34, y: 46, w: 40, h: 32 },
      reveal: { x: 53, y: 58 },
      revealScaleX: 1.71,
      revealScaleY: 1.78,
      plainCardKey: "prop-zhuyin-card-starfruit-plain",
      reactionText: "楊桃！切開來像星星！",
      reactionAudio: "mimi-courtyard-seek-starfruit-reaction",
      introAudio: "mimi-courtyard-seek-starfruit-intro",
      foundAudio: "mimi-courtyard-seek-starfruit-found",
      guideAudio: "buzto-courtyard-seek-starfruit-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-ang",
    }, soundSimilar: ["ㄢ"] }),
  s("ㄥ", {
    cardKey: "prop-zhuyin-card-bee",
    seek: {
      word: "蜜蜂",
      hotspot: { x: 27, y: 47, w: 51, h: 35 },
      reveal: { x: 52, y: 60 },
      revealScaleX: 2.55,
      revealScaleY: 2.03,
      plainCardKey: "prop-zhuyin-card-bee-plain",
      reactionText: "蜜蜂！它嗡嗡嗡，在花上面飛！",
      reactionAudio: "mimi-courtyard-seek-bee-reaction",
      introAudio: "mimi-courtyard-seek-bee-intro",
      foundAudio: "mimi-courtyard-seek-bee-found",
      guideAudio: "buzto-courtyard-seek-bee-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-eng",
    }, soundSimilar: ["ㄣ"] }),
  s("ㄦ", {
    cardKey: "prop-zhuyin-card-ears",
    seek: {
      word: "耳朵",
      hotspot: { x: 33, y: 64, w: 35, h: 16 },
      reveal: { x: 51, y: 69 },
      revealScaleX: 1.49,
      plainCardKey: "prop-zhuyin-card-ears-plain",
      reactionText: "耳朵！我聽到你說話了！",
      reactionAudio: "mimi-courtyard-seek-ears-reaction",
      introAudio: "mimi-courtyard-seek-ears-intro",
      foundAudio: "mimi-courtyard-seek-ears-found",
      guideAudio: "buzto-courtyard-seek-ears-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-er",
    },
  }),
  s("ㄧ", {
    cardKey: "prop-zhuyin-card-toothbrush",
    seek: {
      word: "牙刷",
      hotspot: { x: 32, y: 75, w: 27, h: 16 },
      reveal: { x: 46, y: 76 },
      revealScaleX: 1.25,
      revealScaleY: 1.25,
      plainCardKey: "prop-zhuyin-card-toothbrush-plain",
      reactionText: "牙刷！我每天刷牙，牙齒亮晶晶！",
      reactionAudio: "mimi-courtyard-seek-toothbrush-reaction",
      introAudio: "mimi-courtyard-seek-toothbrush-intro",
      foundAudio: "mimi-courtyard-seek-toothbrush-found",
      guideAudio: "buzto-courtyard-seek-toothbrush-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-yi",
    },
  }),
  s("ㄨ", {
    cardKey: "prop-zhuyin-card-turtle",
    seek: {
      word: "烏龜",
      hotspot: { x: 34, y: 51, w: 33, h: 32 },
      reveal: { x: 54, y: 62 },
      revealScaleX: 1.86,
      revealScaleY: 1.85,
      plainCardKey: "prop-zhuyin-card-turtle-plain",
      reactionText: "烏龜！它慢慢走，我陪它慢慢走！",
      reactionAudio: "mimi-courtyard-seek-turtle-reaction",
      introAudio: "mimi-courtyard-seek-turtle-intro",
      foundAudio: "mimi-courtyard-seek-turtle-found",
      guideAudio: "buzto-courtyard-seek-turtle-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-wu",
    },
  }),
  s("ㄩ", {
    cardKey: "prop-zhuyin-card-fishbowl",
    seek: {
      word: "魚缸",
      hotspot: { x: 13, y: 44, w: 57, h: 49 },
      reveal: { x: 46, y: 58 },
      revealScaleX: 3.11,
      revealScaleY: 3.15,
      plainCardKey: "prop-zhuyin-card-fishbowl-plain",
      reactionText: "魚缸！小魚在裡面游來游去！",
      reactionAudio: "mimi-courtyard-seek-fishbowl-reaction",
      introAudio: "mimi-courtyard-seek-fishbowl-intro",
      foundAudio: "mimi-courtyard-seek-fishbowl-found",
      guideAudio: "buzto-courtyard-seek-fishbowl-tap-replay",
      symbolAudio: "mimi-zhuyin-symbol-yu",
    },
  }),
];

export const zhuyinSymbolByGlyph = new Map(
  zhuyinSymbols.map((symbol) => [symbol.glyph, symbol]),
);

export const zhuyinSymbolByCardKey = new Map(
  zhuyinSymbols
    .filter((symbol) => symbol.cardKey)
    .map((symbol) => [symbol.cardKey as string, symbol]),
);
