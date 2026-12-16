import type { MotherAction, RabbitAction } from "@/interfaces/character";
import type { OptionState } from "@/interfaces/controls";
import {
  staticPracticeWord,
  type ChoiceRecord,
  type PracticePhase,
  type ScriptData,
  type ScriptSegment,
  type WordEntry,
} from "@/interfaces/flow";
import type { MaterialItem, MaterialState } from "@/interfaces/props";
import type { StageFocus } from "@/interfaces/scene";
import type { SlideTrackMode } from "@/interfaces/track";

/**
 * State package for the interactive-cartoon player (T25): current
 * segment + choice record -> each component's props, in one place,
 * outside the assembly page. Pure functions so the mapping can be
 * verified without a browser; the page only wires events back into
 * the flow. Story state lives in useScriptFlow, never here.
 *
 * This package plus the episode API (src/api/) is the player's
 * data boundary: script data arrives through the API (mock today,
 * backend DB later), and this mapping is the only place that turns
 * segment state into component props, so swapping the mock for the
 * real API does not touch the assembly page.
 */

/** Fill `{key}` placeholders in reaction text from the record. */
export function fillRecord(text: string, records: ChoiceRecord): string {
  return text.replace(/\{(\w+)\}/g, (_, key: string) => records[key] ?? "");
}

/** Speech-bubble text for the current segment (parent-facing). */
export function bubbleText(
  segment: ScriptSegment | null,
  records: ChoiceRecord,
): string {
  if (!segment) return "";
  switch (segment.type) {
    case "line":
    case "reaction":
    case "ending":
      return fillRecord(segment.text, records);
    case "choice":
    case "material":
    case "practice":
      return segment.prompt;
  }
}

export function bubbleZhuyin(
  segment: ScriptSegment | null,
  words: Record<string, WordEntry>,
): string | undefined {
  if (segment?.type === "line" || segment?.type === "choice") {
    return segment.zhuyin;
  }
  if (segment?.type === "practice") {
    return staticPracticeWord(words, segment)?.symbols.join("");
  }
  return undefined;
}

/** Practice segments dim the stage so the track stands out. */
export function stageFocus(segment: ScriptSegment | null): StageFocus {
  return segment?.type === "practice" ? "dimmed" : "normal";
}

const RABBIT_ACTIONS: RabbitAction[] = [
  "idle",
  "speaking",
  "happy",
  "waving",
  "pointing",
  "stirring",
];

/** Rabbit action: the segment's action vocabulary when she is the
 *  speaker, pointing while asking, speaking while voice plays. */
export function rabbitAction(
  segment: ScriptSegment | null,
  speaking: boolean,
): RabbitAction {
  if (!segment) return "idle";
  if (
    segment.speaker === "rabbit" &&
    "action" in segment &&
    segment.action &&
    RABBIT_ACTIONS.includes(segment.action as RabbitAction)
  ) {
    return segment.action as RabbitAction;
  }
  if (segment.type === "choice" || segment.type === "material") {
    return "pointing";
  }
  if (speaking && segment.speaker === "rabbit") return "speaking";
  return "idle";
}

const MOTHER_ACTIONS: MotherAction[] = [
  "idle",
  "speaking",
  "happy",
  "waving",
  "receiving",
  "eating",
];

export function motherAction(
  segment: ScriptSegment | null,
  speaking: boolean,
): MotherAction {
  if (!segment || segment.speaker !== "mother") return "idle";
  if (
    "action" in segment &&
    segment.action &&
    MOTHER_ACTIONS.includes(segment.action as MotherAction)
  ) {
    return segment.action as MotherAction;
  }
  return speaking ? "speaking" : "idle";
}

/** Mother appears when she speaks (the ending); the rabbit leads. */
export function motherVisible(segment: ScriptSegment | null): boolean {
  return segment?.speaker === "mother";
}

/** Track presentation mode from the practice phase. */
export function trackMode(
  segment: ScriptSegment | null,
  phase: PracticePhase,
): SlideTrackMode {
  if (segment?.type !== "practice") return "demo";
  if (segment.mode === "challenge") return "challenge";
  return phase === "demo" ? "demo" : "practice";
}

/** Choice option states: all available while waiting; the flow
 *  advances on select, so no option stays selected on screen. While
 *  a flight or speech lock is active the page locks them. */
export function choiceStates(
  segment: ScriptSegment | null,
  locked: boolean,
): Record<string, OptionState> {
  if (segment?.type !== "choice") return {};
  return Object.fromEntries(
    segment.options.map((option) => [
      option.id,
      locked ? "locked" : "available",
    ]),
  ) as Record<string, OptionState>;
}

/** Material tray states from materials already in the bowl. */
export function materialStates(
  segment: ScriptSegment | null,
  materials: string[],
  flying: boolean,
): Record<string, MaterialState> {
  if (segment?.type !== "material") return {};
  return Object.fromEntries(
    segment.items.map((item) => [
      item.id,
      materials.includes(item.id)
        ? "selected"
        : flying
          ? "locked"
          : "available",
    ]),
  ) as Record<string, MaterialState>;
}

/** All material items a script defines, by id (for bowl/plate). */
export function scriptMaterials(script: ScriptData): Map<string, MaterialItem> {
  const items = new Map<string, MaterialItem>();
  for (const scene of script.scenes) {
    for (const segment of scene.segments) {
      if (segment.type === "material") {
        for (const item of segment.items) items.set(item.id, item);
      }
    }
  }
  return items;
}

export function bowlContents(
  script: ScriptData,
  materials: string[],
): MaterialItem[] {
  const items = scriptMaterials(script);
  return materials
    .map((id) => items.get(id))
    .filter((item): item is MaterialItem => Boolean(item));
}

/** The finished plate shows once a reaction segment has played
 *  (the reveal) and stays for plating and the ending. */
export function plateVisible(
  segment: ScriptSegment | null,
  seenReaction: boolean,
): boolean {
  return seenReaction || segment?.type === "ending";
}

/** Decoration color from a recorded sauce choice, when present. */
export function decorationColor(records: ChoiceRecord): string | undefined {
  switch (records.sauce) {
    case "strawberry":
      return "#e63946";
    case "caramel":
      return "#c47b3a";
    default:
      return undefined;
  }
}
