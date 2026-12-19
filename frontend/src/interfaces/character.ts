/**
 * Shared contract for character components (tracker task T18).
 *
 * The script flow addresses every character through this contract and
 * characters report back through it, so the script format never needs
 * per-character special cases. Each character extends the generics with
 * its own actions and appearance fields when its organism is built;
 * implementations (SVG layers, animation) stay per character — this
 * file is types only, no base component and no shared implementation.
 *
 * Contract rules for implementations:
 * - An unknown action leaves the character at "idle"; it must not
 *   throw or stall the plot.
 * - Tapping the character only emits "tap"; whether a menu opens
 *   (e.g. outfit choice) is decided by the flow, not the character.
 * - Dialogue audio belongs to the flow; the character only performs
 *   the "speaking" state while the flow plays the voice.
 * - "action-done" is emitted after the action finishes, carrying the
 *   action name, so the flow can advance the plot.
 * - Expression is part of the action state for now (e.g. "happy");
 *   a separate expression axis is added only when a plot needs
 *   combined action + expression states.
 */

/** Actions every character supports. Character-specific actions
 *  (e.g. the rabbit's "pointing" and "stirring") extend this union
 *  in the character's own type, not here. */
export type CharacterAction = "idle" | "speaking" | "happy" | "waving";

export interface CharacterProps<
  Action extends string = CharacterAction,
  Appearance = Record<string, unknown>,
> {
  /** Current action state, decided by the script flow. */
  action?: Action;
  /** Appearance fields are defined per character (e.g. outfit). */
  appearance?: Appearance;
  /** Which way the character faces. */
  facing?: "left" | "right";
}

export interface CharacterEmits<Action extends string = CharacterAction> {
  /** The current action finished performing. */
  "action-done": [action: Action];
  /** The child tapped the character. */
  tap: [];
}

/** Rabbit-specific actions on top of the common set (T19). */
export type RabbitAction = CharacterAction | "pointing" | "stirring" | "clapping" | "sitting";

export interface RabbitAppearance {
  outfit?: "apron" | "dress" | "overalls" | "heart" | "star";
}

/** Mother-specific actions on top of the common set (T19). */
export type MotherAction = CharacterAction | "receiving" | "eating";

export interface MotherAppearance {
  outfitColor?: string;
}

/** Bear/cat actions (park situation): shared social actions. */
export type BearAction = CharacterAction | "clapping" | "sitting" | "covering-ears" | "tired";
export type CatAction = CharacterAction | "clapping" | "sitting" | "covering-ears" | "tired";
