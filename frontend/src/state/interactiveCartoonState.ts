import type {
  BearAction,
  CatAction,
  MotherAction,
  RabbitAction,
  RabbitAppearance,
} from "@/interfaces/character";
import type { OptionState } from "@/interfaces/controls";
import type {
  ChoiceRecord,
  PracticePhase,
  ScriptData,
  ScriptScene,
  ScriptSegment,
  WordEntry,
} from "@/interfaces/flow";
import type { MaterialItem, MaterialState } from "@/interfaces/props";
import type { StageFocus, StageMode } from "@/interfaces/scene";
import type { SlideTrackMode } from "@/interfaces/track";
import {
  actionKeys as actionIds,
  backgroundKeys as backgroundIds,
  characterKeys as characterIds,
  stageModeKeys as stageModeIds,
} from "@/constants/vocabularyKeys";
import { vocabularyKeyOrSelf } from "@/state/vocabularyCatalog";

/**
 * State package for the interactive-cartoon player (T25): current
 * segment + choice record -> each component's props, in one place,
 * outside the assembly page. Pure functions so the mapping can be
 * verified without a browser; the page only wires events back into
 * the flow. Story state lives in useScriptFlow, never here.
 *
 * This package plus the situation API (src/api/) is the player's
 * data boundary: script data arrives through the API (backend DB
 * since US-024), and this mapping is the only place that turns
 * segment state into component props. Script interpretation
 * (record-mapped words, derivations, scene and prop state) is
 * resolved centrally in the flow (R2b); this package only maps
 * that resolved state onto props.
 */

/** Fill `{key}` placeholders from the record (R2b): the declared
 *  label when the flow tracked one (chosen option name, derivation
 *  outcome label), else the raw record value, else empty. */
export function fillRecord(
  text: string,
  records: ChoiceRecord,
  labels: ChoiceRecord = {},
): string {
  return text.replace(
    /\{(\w+)\}/g,
    (_, key: string) => labels[key] ?? records[key] ?? "",
  );
}

/** Speech-bubble text for the current segment (parent-facing). */
export function bubbleText(
  segment: ScriptSegment | null,
  records: ChoiceRecord,
  labels: ChoiceRecord = {},
): string {
  if (!segment) return "";
  switch (segment.type) {
    case "line":
    case "reaction":
    case "ending":
      return fillRecord(segment.text, records, labels);
    case "choice":
    case "material":
    case "practice":
      return fillRecord(segment.prompt, records, labels);
    case "seek":
      // Seek segments play only in the layered player, which runs
      // its own line sequence and bubble; the component player
      // never renders one.
      return "";
  }
}

export function bubbleZhuyin(
  segment: ScriptSegment | null,
  practiceWord?: WordEntry,
): string | undefined {
  if (segment?.type === "line" || segment?.type === "choice") {
    return segment.zhuyin;
  }
  if (segment?.type === "practice") {
    return practiceWord?.symbols.join("");
  }
  return undefined;
}

/** Saturated stage palette from the scene's stage mode (R4a).
 *  The scene carries the persistent setting; unknown vocabulary
 *  ids keep the warm kitchen rather than blanking the stage. */
export function sceneStageMode(scene: ScriptScene | null): StageMode {
  switch (scene ? vocabularyKeyOrSelf(scene.stageMode) : undefined) {
    case stageModeIds.cool:
      return "cool";
    case stageModeIds.magic:
      return "magic";
    case stageModeIds.garden:
      return "garden";
    default:
      return "warm";
  }
}

/** Background vocabulary id for the current scene (issue #56):
 *  the scene declares which place it is, and the assembly page
 *  renders the registered background for that id. Before a scene
 *  is entered (start panel) the kitchen shows. An unknown id
 *  passes through untouched so load validation and the page can
 *  reject it by name — never a silent fallback background. */
export function sceneBackgroundKey(scene: ScriptScene | null): string {
  return scene ? vocabularyKeyOrSelf(scene.backgroundId) : backgroundIds.kitchen;
}

/** Parent-facing label for the current speaker. Character ids are
 *  UUID vocabulary; this player knows its two recurring speakers by
 *  name by vocabulary key (vocabularyKeys) and shows no label for a future character
 *  until it is registered there — never the raw UUID. */
export function bubbleSpeaker(segment: ScriptSegment | null): string {
  const speaker = segment ? vocabularyKeyOrSelf(segment.speaker) : "";
  if (speaker === characterIds.mother) return "兔媽媽";
  if (speaker === characterIds.rabbit) return "小兔子";
  if (speaker === characterIds.bear) return "小熊";
  if (speaker === characterIds.cat) return "小貓";
  return "";
}

/** Parent-facing progress step label declared by the scene. */
export function stepLabel(scene: ScriptScene | null): string | undefined {
  return scene?.stepLabel;
}

const RABBIT_OUTFITS: NonNullable<RabbitAppearance["outfit"]>[] = [
  "apron",
  "dress",
  "overalls",
  "heart",
  "star",
];

/** Rabbit outfit from the appearance record (D11: the opening
 *  outfit choice is a script choice recorded as appearance).
 *  Unknown or missing values keep the default outfit. */
export function rabbitAppearance(records: ChoiceRecord): RabbitAppearance {
  const outfit = records.appearance;
  return RABBIT_OUTFITS.includes(
    outfit as NonNullable<RabbitAppearance["outfit"]>,
  )
    ? { outfit: outfit as RabbitAppearance["outfit"] }
    : {};
}

/** Practice segments dim the stage so the track stands out. */
export function stageFocus(segment: ScriptSegment | null): StageFocus {
  return segment?.type === "practice" ? "dimmed" : "normal";
}

/** Action vocabulary UUID -> rabbit component action. */
const RABBIT_ACTIONS: Record<string, RabbitAction> = {
  [actionIds.happy]: "happy",
  [actionIds.waving]: "waving",
  [actionIds.pointing]: "pointing",
  [actionIds.stirring]: "stirring",
  [actionIds.clapping]: "clapping",
  [actionIds.sitting]: "sitting",
};

/** Rabbit action: the segment's action vocabulary when she is the
 *  speaker, pointing while asking, speaking while voice plays. */
export function rabbitAction(
  segment: ScriptSegment | null,
  speaking: boolean,
): RabbitAction {
  if (!segment) return "idle";
  if (
    vocabularyKeyOrSelf(segment.speaker) === characterIds.rabbit &&
    "action" in segment &&
    segment.action &&
    RABBIT_ACTIONS[vocabularyKeyOrSelf(segment.action)]
  ) {
    return RABBIT_ACTIONS[vocabularyKeyOrSelf(segment.action)];
  }
  if (segment.type === "choice" || segment.type === "material") {
    return "pointing";
  }
  if (speaking && vocabularyKeyOrSelf(segment.speaker) === characterIds.rabbit)
    return "speaking";
  return "idle";
}

/** Action vocabulary UUID -> mother component action. */
const MOTHER_ACTIONS: Record<string, MotherAction> = {
  [actionIds.happy]: "happy",
  [actionIds.waving]: "waving",
  [actionIds.receiving]: "receiving",
  [actionIds.eating]: "eating",
};

export function motherAction(
  segment: ScriptSegment | null,
  speaking: boolean,
): MotherAction {
  if (!segment || vocabularyKeyOrSelf(segment.speaker) !== characterIds.mother)
    return "idle";
  if (
    "action" in segment &&
    segment.action &&
    MOTHER_ACTIONS[vocabularyKeyOrSelf(segment.action)]
  ) {
    return MOTHER_ACTIONS[vocabularyKeyOrSelf(segment.action)];
  }
  return speaking ? "speaking" : "idle";
}

/** Characters present come from the scene (R2b); before a scene
 *  is entered the rabbit leads and the mother is absent. */
export function rabbitVisible(scene: ScriptScene | null): boolean {
  return (
    !scene ||
    scene.characters.some((id) => vocabularyKeyOrSelf(id) === characterIds.rabbit)
  );
}

export function motherVisible(
  segment: ScriptSegment | null,
  scene?: ScriptScene | null,
): boolean {
  if (scene)
    return scene.characters.some(
      (id) => vocabularyKeyOrSelf(id) === characterIds.mother,
    );
  return segment ? vocabularyKeyOrSelf(segment.speaker) === characterIds.mother : false;
}

const SOCIAL_ACTIONS: Record<string, BearAction> = {
  [actionIds.happy]: "happy",
  [actionIds.waving]: "waving",
  [actionIds.clapping]: "clapping",
  [actionIds.sitting]: "sitting",
  [actionIds.coveringEars]: "covering-ears",
  [actionIds.tired]: "tired",
};

function socialAction(
  segment: ScriptSegment | null,
  speaking: boolean,
  speakerId: string,
): BearAction {
  if (!segment || vocabularyKeyOrSelf(segment.speaker) !== speakerId) {
    // A tired/sitting cat keeps resting while others speak in the
    // rest scene; the segment action still names her state there.
    return "idle";
  }
  if (
    "action" in segment &&
    segment.action &&
    SOCIAL_ACTIONS[vocabularyKeyOrSelf(segment.action)]
  ) {
    return SOCIAL_ACTIONS[vocabularyKeyOrSelf(segment.action)];
  }
  return speaking ? "speaking" : "idle";
}

export function bearAction(segment: ScriptSegment | null, speaking: boolean): BearAction {
  return socialAction(segment, speaking, characterIds.bear);
}
export function catAction(segment: ScriptSegment | null, speaking: boolean): CatAction {
  return socialAction(segment, speaking, characterIds.cat);
}
export function bearVisible(scene: ScriptScene | null): boolean {
  return Boolean(
    scene?.characters.some((id) => vocabularyKeyOrSelf(id) === characterIds.bear),
  );
}
export function catVisible(scene: ScriptScene | null): boolean {
  return Boolean(
    scene?.characters.some((id) => vocabularyKeyOrSelf(id) === characterIds.cat),
  );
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
