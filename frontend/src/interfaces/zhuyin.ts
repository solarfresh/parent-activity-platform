/**
 * The zhuyin teaching-data shapes (US-087): what one symbol's
 * anchor card carries in its catalog item data (the `zhuyin`
 * field of the item's data, written by the backend seed and
 * checked by the backend validator at import). The frontend
 * derives these from catalog entries at the point of use
 * (services/zhuyinData); it does not keep a second copy of the
 * curriculum data.
 */
export interface ZhuyinSymbol {
  glyph: string;
  /** Catalog key of the symbol's anchor card — the item the
   *  teaching data was read from. */
  cardKey: string;
  /** Glyphs too shape-similar to share a batch with this one. */
  shapeSimilar: string[];
  /** Glyphs too sound-similar to share a batch with this one. */
  soundSimilar: string[];
  /** S3 seek-the-symbol teaching data (US-069), when the
   *  symbol's anchor artwork has been measured and its lines
   *  recorded. */
  seek?: ZhuyinSeekData;
  /** The S4 listening-practice hint line for this symbol, as
   *  the key of its dialogue catalog item (US-112): the line
   *  itself — speaker, text, recording — lives on that item
   *  and is read through the dialogue line module; the card
   *  only names it. Optional in the data (US-112 decision:
   *  a missing hint does not block the card), so consumers
   *  that need one fail loudly when it is absent. */
  hint?: string;
}

/** Teaching data for the S3 seek segment: the anchor word,
 *  where the symbol hides in the anchor artwork, and the
 *  per-symbol recordings. The hotspot and reveal point are
 *  properties of the artwork, so they live with the symbol,
 *  not in any one script; coordinates are percent of the card
 *  (x/y the hotspot's top-left, reveal the point the floated
 *  glyph centres on). The reaction line is per-symbol content
 *  — Mimi reacts to the anchor object itself — written and
 *  recorded symbol by symbol, never templated (design decision
 *  2026-12-24). The artwork itself is the anchor card item's
 *  "image" media, so no picture key rides along here: readers
 *  use the symbol's cardKey. */
export interface ZhuyinSeekData {
  anchorWord: string;
  hotspot: { x: number; y: number; w: number; h: number };
  reveal: { x: number; y: number };
  /** Hand-tuned override for the revealed glyph's stretch, per
   *  axis. The scale itself is derived at playback — hotspot
   *  size divided by the glyph's ink box in the player's font
   *  (services/revealScale) — so the ink, not the em box, fills
   *  the hotspot; a stored value is written only when a card's
   *  tuned result deliberately departs from that derivation,
   *  and it wins over the derived value for its axis. */
  revealScaleX?: number;
  revealScaleY?: number;
  /** The card's four seek lines as dialogue item keys (US-111
   *  T01): the lines themselves — speaker, text, recording —
   *  live on those items and are read through the dialogue line
   *  module; the card only names them. */
  reaction: string;
  intro: string;
  found: string;
  guide: string;
  symbolAudio: string;
}
