/**
 * School gate background layer anchors (US-066 T03).
 *
 * The background image (school-gate-background.webp) is a 1280x720 canvas
 * with no mailbox, characters, or text. Later layers (T04 mailbox,
 * T05 invitation cards, T06 Buzto poses) align to these anchors.
 * Coordinates are percentages of the canvas so layers stay aligned at
 * any display size. x grows right, y grows down; each anchor is the
 * bottom-center point where the layer stands on the ground.
 */
export const SCHOOL_GATE_CANVAS = { width: 1280, height: 720 } as const;

export const SCHOOL_GATE_ANCHORS = {
  /** Mailbox stands on the grass in front of the right gate pillar (S1). */
  mailbox: { x: 82, y: 87.5 },
  /** Buzto stops in front of the mailbox, lower-left foreground (S1). */
  buzto: { x: 18, y: 96 },
  /** Three invitation cards spread across the foreground grass (S2). */
  cards: [
    { x: 32, y: 88 },
    { x: 50, y: 90 },
    { x: 68, y: 88 },
  ],
} as const;
