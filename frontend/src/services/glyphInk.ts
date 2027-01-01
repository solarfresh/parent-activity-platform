/**
 * Ink-box measurement for glyphs in the player's font (A20 /
 * US-109 T03): the box the glyph's visible strokes occupy, as
 * fractions of the 1em box, measured with canvas text metrics in
 * the same family stack and weight ZhuyinSeekReveal renders
 * with — so the box describes the glyph the child actually
 * sees, on the device actually rendering it, and a substituted
 * font is compensated as rendered rather than as designed.
 *
 * Measured once per glyph at a large reference size and cached.
 * The seek screen renders the target glyph from the moment its
 * segment starts (the reference card), so the face is loaded
 * before any reveal needs measuring. A font that yields no
 * metrics is a named error, never a silent unit box.
 */

const MEASURE_SIZE = 1000;
const FONT_STACK = `"Noto Sans TC", "Noto Sans CJK TC", sans-serif`;

let context: CanvasRenderingContext2D | null = null;
const cache = new Map<string, { width: number; height: number }>();

export function glyphInkBox(
  glyph: string,
): { width: number; height: number } {
  const hit = cache.get(glyph);
  if (hit) return hit;
  if (!context) {
    context = document.createElement("canvas").getContext("2d");
  }
  if (!context) {
    throw new Error(
      "glyphInk: canvas 2d context unavailable for ink measurement",
    );
  }
  context.font = `900 ${MEASURE_SIZE}px ${FONT_STACK}`;
  const metrics = context.measureText(glyph);
  const box = {
    width:
      (metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight) /
      MEASURE_SIZE,
    height:
      (metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent) /
      MEASURE_SIZE,
  };
  if (!(box.width > 0) || !(box.height > 0)) {
    throw new Error(
      `glyphInk: no ink metrics for ${glyph} — the Noto Sans TC 900 ` +
        "font is not available",
    );
  }
  cache.set(glyph, box);
  return box;
}
