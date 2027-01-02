import { beforeEach, describe, expect, it } from "vitest";

import { setCatalogEntries } from "@/state/catalog";
import type { CatalogEntry } from "@/state/catalog";
import {
  zhuyinSymbolByGlyph,
  zhuyinSymbolForCardKey,
} from "@/services/zhuyinData";

/**
 * Zhuyin derivation (US-087 T02, D09): symbols are derived
 * from catalog entries' data at the point of use. The
 * derivation checks the fields it reads and throws naming the
 * item and field; content rules (completeness, symmetry) stay
 * with the backend validator and are not re-checked here.
 */
function entry(
  key: string,
  data: Record<string, unknown>,
): CatalogEntry {
  return {
    id: `id-${key}`,
    key,
    kind: "prop",
    name: key,
    media: {},
    data,
  };
}

const cupData = {
  anchorWord: "杯子",
  zhuyin: {
    glyph: "ㄅ",
    order: 1,
    shapeSimilar: ["ㄉ"],
    soundSimilar: [],
    seek: {
      hotspot: { x: 64, y: 37, w: 26, h: 34 },
      reveal: { x: 77, y: 52 },
      revealScaleX: 1.19,
      revealScaleY: 1.57,
      reaction: "dialogue-mimi-seek-cup-reaction",
      intro: "dialogue-mimi-seek-cup-intro",
      found: "dialogue-mimi-seek-cup-found",
      guide: "dialogue-buzto-seek-cup-guide",
      symbolAudio: "symbol",
    },
  },
};

describe("zhuyinData derivation", () => {
  beforeEach(() => {
    setCatalogEntries([
      entry("prop-zhuyin-card-cup", cupData),
      entry("prop-zhuyin-card-knife", {
        zhuyin: {
          glyph: "ㄉ",
          order: 5,
          shapeSimilar: ["ㄅ"],
          soundSimilar: [],
        },
      }),
      entry("prop-cup", {}),
    ]);
  });

  it("derives a symbol from the card item's data, cardKey from the item", () => {
    const symbol = zhuyinSymbolForCardKey("prop-zhuyin-card-cup");
    expect(symbol).toEqual({
      glyph: "ㄅ",
      cardKey: "prop-zhuyin-card-cup",
      shapeSimilar: ["ㄉ"],
      soundSimilar: [],
      seek: {
        anchorWord: "杯子",
        hotspot: { x: 64, y: 37, w: 26, h: 34 },
        reveal: { x: 77, y: 52 },
        revealScaleX: 1.19,
        revealScaleY: 1.57,
        reaction: "dialogue-mimi-seek-cup-reaction",
        intro: "dialogue-mimi-seek-cup-intro",
        found: "dialogue-mimi-seek-cup-found",
        guide: "dialogue-buzto-seek-cup-guide",
        symbolAudio: "symbol",
      },
    });
    // The seek data carries no picture key: the artwork is the
    // card item's own image, reached through cardKey.
    expect(symbol?.seek).not.toHaveProperty("pictureKey");
  });

  it("derives a symbol without seek data when the data has none", () => {
    const symbol = zhuyinSymbolForCardKey("prop-zhuyin-card-knife");
    expect(symbol?.glyph).toBe("ㄉ");
    expect(symbol?.seek).toBeUndefined();
  });

  it("derives the hint key when the data carries one, none when it does not", () => {
    setCatalogEntries([
      entry("prop-zhuyin-card-cup", {
        ...cupData,
        zhuyin: { ...cupData.zhuyin, hint: "dialogue-mimi-hint-cup" },
      }),
      entry("prop-zhuyin-card-knife", {
        zhuyin: { glyph: "ㄉ", order: 5, shapeSimilar: [], soundSimilar: [] },
      }),
    ]);
    expect(zhuyinSymbolForCardKey("prop-zhuyin-card-cup")?.hint).toBe(
      "dialogue-mimi-hint-cup",
    );
    expect(zhuyinSymbolForCardKey("prop-zhuyin-card-knife")?.hint).toBeUndefined();
  });

  it("throws naming item and field when the hint is not a non-empty string", () => {
    setCatalogEntries([
      entry("prop-zhuyin-card-cup", {
        zhuyin: {
          glyph: "ㄅ",
          order: 1,
          shapeSimilar: [],
          soundSimilar: [],
          hint: 42,
        },
      }),
    ]);
    expect(() => zhuyinSymbolForCardKey("prop-zhuyin-card-cup")).toThrow(
      /prop-zhuyin-card-cup.*hint/,
    );
  });

  it("returns null for an item that carries no zhuyin data", () => {
    expect(zhuyinSymbolForCardKey("prop-cup")).toBeNull();
  });

  it("throws naming the key for an unknown card key", () => {
    expect(() => zhuyinSymbolForCardKey("no-such-key")).toThrow(
      'unknown catalog key "no-such-key"',
    );
  });

  it("resolves a symbol by glyph across the entries", () => {
    expect(zhuyinSymbolByGlyph("ㄉ")?.cardKey).toBe(
      "prop-zhuyin-card-knife",
    );
    expect(zhuyinSymbolByGlyph("ㄅ")?.cardKey).toBe(
      "prop-zhuyin-card-cup",
    );
  });

  it("returns null by glyph when no item carries that glyph", () => {
    expect(zhuyinSymbolByGlyph("oven")).toBeNull();
    expect(zhuyinSymbolByGlyph("ㄦ")).toBeNull();
  });

  it("throws naming item and field when the glyph is missing", () => {
    setCatalogEntries([
      entry("prop-bad", { zhuyin: { shapeSimilar: [], soundSimilar: [] } }),
    ]);
    expect(() => zhuyinSymbolForCardKey("prop-bad")).toThrow(
      'zhuyin teaching data on catalog item "prop-bad": field "glyph" is not a non-empty string',
    );
  });

  it("throws naming item and field when a similarity list is not glyphs", () => {
    setCatalogEntries([
      entry("prop-bad", {
        zhuyin: { glyph: "ㄅ", shapeSimilar: "ㄉ", soundSimilar: [] },
      }),
    ]);
    expect(() => zhuyinSymbolForCardKey("prop-bad")).toThrow(
      'zhuyin teaching data on catalog item "prop-bad": field "shapeSimilar" is not an array of glyph strings',
    );
  });

  it("throws naming item and field when a seek field is missing", () => {
    setCatalogEntries([
      entry("prop-bad", {
        anchorWord: "杯子",
        zhuyin: {
          glyph: "ㄅ",
          shapeSimilar: [],
          soundSimilar: [],
          seek: {
            hotspot: { x: 1, y: 2, w: 3, h: 4 },
            reveal: { x: 5, y: 6 },
            intro: "dialogue-mimi-seek-cup-intro",
            found: "dialogue-mimi-seek-cup-found",
            guide: "dialogue-buzto-seek-cup-guide",
            symbolAudio: "symbol",
          },
        },
      }),
    ]);
    expect(() => zhuyinSymbolForCardKey("prop-bad")).toThrow(
      'zhuyin teaching data on catalog item "prop-bad": field "seek.reaction" is not a non-empty string',
    );
  });

  it("reads the anchor word from the item level, never from seek.word", () => {
    setCatalogEntries([
      entry("prop-bad", {
        zhuyin: {
          glyph: "ㄅ",
          shapeSimilar: [],
          soundSimilar: [],
          seek: {
            word: "杯子",
            hotspot: { x: 1, y: 2, w: 3, h: 4 },
            reveal: { x: 5, y: 6 },
            reaction: "dialogue-mimi-seek-cup-reaction",
            intro: "dialogue-mimi-seek-cup-intro",
            found: "dialogue-mimi-seek-cup-found",
            guide: "dialogue-buzto-seek-cup-guide",
            symbolAudio: "symbol",
          },
        },
      }),
    ]);
    expect(() => zhuyinSymbolForCardKey("prop-bad")).toThrow(
      'zhuyin teaching data on catalog item "prop-bad": field "anchorWord" is not a non-empty string',
    );
  });

  it("does not re-check content rules: asymmetric groups derive fine (D09)", () => {
    setCatalogEntries([
      entry("prop-a", {
        zhuyin: { glyph: "ㄅ", shapeSimilar: ["ㄉ"], soundSimilar: [] },
      }),
      entry("prop-b", {
        zhuyin: { glyph: "ㄉ", shapeSimilar: [], soundSimilar: [] },
      }),
    ]);
    expect(zhuyinSymbolForCardKey("prop-a")?.shapeSimilar).toEqual(["ㄉ"]);
    expect(zhuyinSymbolForCardKey("prop-b")?.shapeSimilar).toEqual([]);
  });
});
