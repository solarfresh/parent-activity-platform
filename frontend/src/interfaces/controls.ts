/**
 * Controls domain contract (tracker task T23). The flow decides what
 * is asked, which options exist, and what a choice does to the story;
 * control components only present and report what was tapped. State
 * is given from outside — components never change their own state.
 *
 * Decisions (2026-12-15): this batch is the four core components
 * (SpeechBubble, ChoiceOption, ChoiceGroup, PictureButton); color
 * picking (ColorSwatch/ColorPicker) is deferred. VButton is built
 * now, ahead of the atoms stage, and PictureButton is assembled from
 * it; VIcon and HeartIcon still wait for the atoms stage. The speech
 * bubble is tappable and emits "replay" so the flow can repeat the
 * voice line. A choice can be changed until the story reacts; the
 * flow decides when to lock, and an option's state can move back
 * from selected to available.
 *
 * Boundaries: PictureButton is the generic picture button,
 * ChoiceOption is one option of a choice, MaterialTrayItem is one
 * material on the tray — three separate implementations, none
 * standing in for another. Controls never hardcode story words;
 * option content comes from script data.
 */

/** Option state given by the flow. Locked is truly not tappable;
 *  selected does not emit again. */
export type OptionState = "available" | "selected" | "locked";

export interface ChoiceOptionData {
  id: string;
  /** Catalog id of the item this option is (US-105 kind
   *  "item"); PropPicture renders the item's illustration. */
  itemId?: string;
  /** Decorative prop catalog id (US-105 kind "text");
   *  PropPicture renders it, script data never carries emoji.
   *  Absent (with no itemId) shows no picture. */
  pictureId?: string;
  /** Name spoken aloud; small text is for the co-viewing parent. */
  name: string;
  /** Large zhuyin under the picture (R4b); absent shows none. */
  zhuyin?: string;
}

/** Who a picture button is for; presentation keeps parent actions
 *  distinct from child options so the child does not tap them. */
export type ButtonAudience = "child" | "parent";

export interface VButtonProps {
  /** Truly not tappable when true. */
  disabled?: boolean;
  /** Accessible label, e.g. the spoken name. */
  label?: string;
}

export interface VButtonEmits {
  press: [];
}

export interface PictureButtonProps {
  /** Picture shown on the button, e.g. an emoji or symbol. */
  picture: string;
  /** Small text for the co-viewing parent; the child hears voice. */
  name: string;
  audience?: ButtonAudience;
  /** Locked by the flow: truly not tappable. */
  locked?: boolean;
}

export interface PictureButtonEmits {
  press: [];
}

export interface SpeechBubbleProps {
  /** Line the character says; text is for the co-viewing parent. */
  text: string;
  /** Optional zhuyin line shown with the text. */
  zhuyin?: string;
  /** Parent-facing speaker label shown as a pill above the line. */
  speaker?: string;
  /** Which side the tail points to, toward the speaker. */
  tail?: "left" | "right";
  /** Hidden by the flow; defaults to shown. */
  visible?: boolean;
}

export interface SpeechBubbleEmits {
  /** Bubble tapped: the flow decides whether to replay the voice
   *  line and whether to lock during replay. */
  replay: [];
}

export interface ChoiceOptionProps {
  option: ChoiceOptionData;
  state?: OptionState;
}

export interface ChoiceOptionEmits {
  select: [id: string];
}

export interface ChoiceGroupProps {
  options: ChoiceOptionData[];
  /** State per option id; missing means available. The flow moves
   *  states, including back from selected to available while a
   *  choice can still be changed. */
  states?: Record<string, OptionState>;
}

export interface ChoiceGroupEmits {
  select: [id: string];
}

/** Toast severity given by the flow/store; placement follows it. */
export type ToastSeverity = "error" | "warning" | "info";

export interface ToastItemData {
  id: number;
  message: string;
  severity: ToastSeverity;
}

export interface ToastStackProps {
  /** Visible toasts, already queued and timed by the store. */
  toasts: ToastItemData[];
}

export interface ToastStackEmits {
  /** Close button tapped: the container dismisses via the store. */
  dismiss: [id: number];
}
