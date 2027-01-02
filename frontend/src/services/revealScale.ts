import type { ZhuyinSeekData } from "@/interfaces/zhuyin";
import { glyphInkBox } from "./glyphInk";

/**
 * The seek revealed glyph's stretch (A20 / US-109 T03): derived
 * at the point of use, never stored. Per axis, the scale is the
 * card's hotspot size divided by the glyph's ink size, so the
 * revealed glyph's ink fills the hotspot exactly — the same
 * formula the production measurement script
 * (measure-zhuyin-glyph.py) used when these values were still
 * produced offline and stored per card. A stored revealScaleX /
 * revealScaleY is a hand-tuned override and wins for its axis.
 *
 * `emInCard` carries the layout constants the formula needs —
 * the revealed glyph's 1em box as a fraction of the card on each
 * axis — computed by the caller from SEEK_CONSTANTS so this
 * module stays free of the seek module's own state.
 */

export interface EmInCard {
  height: number;
  width: number;
}

export function revealScaleFor(
  seek: ZhuyinSeekData,
  ink: { width: number; height: number },
  emInCard: EmInCard,
): { scaleX: number; scaleY: number } {
  return {
    scaleX:
      seek.revealScaleX ?? seek.hotspot.w / 100 / emInCard.width / ink.width,
    scaleY:
      seek.revealScaleY ?? seek.hotspot.h / 100 / emInCard.height / ink.height,
  };
}

export function revealScale(
  glyph: string,
  seek: ZhuyinSeekData,
  emInCard: EmInCard,
): { scaleX: number; scaleY: number } {
  return revealScaleFor(seek, glyphInkBox(glyph), emInCard);
}
