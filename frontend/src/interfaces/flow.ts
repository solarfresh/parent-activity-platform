/**
 * Flow domain contract (tracker task T24). The flow is the player's
 * state machine: which segment is playing, when to stop and ask, and
 * how the child's choices change the story. Components only receive
 * state and report events; the flow is the only place story state
 * lives.
 *
 * Decisions (2026-12-15):
 * - Script data is a forward segment list. Each segment carries its
 *   own `next`; a choice segment's options each carry theirs.
 *   Branching and convergence form a DAG shape. Re-asking, retrying,
 *   and replaying are callbacks handled by the flow — they never
 *   appear as back-edges in the data and do not form a cyclic graph.
 * - A practice round is a segment type, not a component. Its rhythm
 *   (demonstrate, stop and practise, parent confirms, story reacts)
 *   lives in useScriptFlow, so any script that marks a segment as
 *   practice gets the same rhythm. Practice fields stay generic
 *   (content, demonstration mode, confirmation), never one episode's
 *   content, so the conversion layer (Backlog US-019) can target
 *   segment types as its vocabulary.
 * - Speech starts as computer voice; the interface reserves a
 *   recorded-audio source so swapping implementation later does not
 *   change callers.
 * - No-response timing belongs to the flow as a flow parameter;
 *   script data carries no timers.
 *
 * Script data is the player's internal input. It is not bound to
 * the script-generation format (tracker task T09); converting a
 * generated script into this shape is later work (US-019).
 */

import type { Ref } from "vue";

/** Who is speaking or acting, by vocabulary id (e.g. "rabbit",
 *  "mother"). The assembling page maps ids to character components. */
export type SpeakerId = string;

/** A conditional jump: taken when every recorded choice in `when`
 *  matches. Rules are tried in order; a rule without `when` is the
 *  fallback. This expresses branching on earlier choices (for
 *  example a transformation reveal) while the data stays a forward
 *  list. */
export interface BranchRule {
  when?: Record<string, string>;
  next: string;
}

/** Where a segment goes next: a segment id, or branch rules. */
export type NextTarget = string | BranchRule[];

interface SegmentBase {
  id: string;
}

/** A character speaks; the flow advances when the voice finishes. */
export interface LineSegment extends SegmentBase {
  type: "line";
  speaker: SpeakerId;
  /** Spoken aloud; small text is for the co-viewing parent. */
  text: string;
  zhuyin?: string;
  /** Character action vocabulary id while speaking. */
  action?: string;
  next: NextTarget;
}

export interface ChoiceOptionSegmentData {
  id: string;
  picture: string;
  /** Name spoken aloud. */
  name: string;
  next: NextTarget;
}

/** A character asks; the child taps a picture option. The choice is
 *  recorded under `recordAs` so later segments can branch on it,
 *  recap it, or derive the finished product from it. */
export interface ChoiceSegment extends SegmentBase {
  type: "choice";
  speaker: SpeakerId;
  prompt: string;
  zhuyin?: string;
  /** Record key for the chosen option id, e.g. "want", "method". */
  recordAs: string;
  options: ChoiceOptionSegmentData[];
}

/** Generic practice content: what is practised, not which episode.
 *  `symbols` are the units the track shows (zhuyin symbols, letters,
 *  numbers); `word` is the familiar word they anchor to. */
export interface PracticeContent {
  word: string;
  symbols: string[];
  picture?: string;
}

/** A practice round as a segment type. `demo` demonstrates first,
 *  then stops for the child; `challenge` skips the demonstration
 *  (ending challenge). Confirmation is by the co-viewing parent. */
export interface PracticeSegment extends SegmentBase {
  type: "practice";
  speaker: SpeakerId;
  prompt: string;
  content: PracticeContent;
  mode: "demo" | "challenge";
  next: NextTarget;
}

/** The child taps materials; the flow records each selection and
 *  only updates material state after the flight finishes
 *  (flight-done), matching the stage contract. */
export interface MaterialSegment extends SegmentBase {
  type: "material";
  speaker: SpeakerId;
  prompt: string;
  recordAs: string;
  items: { id: string; picture: string; name: string }[];
  next: NextTarget;
}

/** The story reacts to a choice: recap, reveal, transformation.
 *  Text may reference recorded choices as `{key}` placeholders,
 *  filled from the choice record. */
export interface ReactionSegment extends SegmentBase {
  type: "reaction";
  speaker: SpeakerId;
  text: string;
  action?: string;
  next: NextTarget;
}

/** Final segment; the flow ends after its voice finishes. */
export interface EndingSegment extends SegmentBase {
  type: "ending";
  speaker: SpeakerId;
  text: string;
  action?: string;
}

export type ScriptSegment =
  | LineSegment
  | ChoiceSegment
  | PracticeSegment
  | MaterialSegment
  | ReactionSegment
  | EndingSegment;

/** One episode as the player eats it: a forward segment list. */
export interface ScriptData {
  id: string;
  title: string;
  /** First segment id. */
  start: string;
  segments: ScriptSegment[];
}

/** Choices the child has made, by record key. Later segments branch
 *  on, recap, and derive outcomes from this record. */
export type ChoiceRecord = Record<string, string>;

/** What the flow is waiting for before it can advance. */
export type WaitingSignal =
  | "speech"
  | "action"
  | "select"
  | "press"
  | "flight"
  | "ended";

/** Phase inside a practice segment. Challenge mode starts at
 *  "practise" (no demonstration). */
export type PracticePhase = "demo" | "practise" | "reaction" | null;

export interface UseScriptFlowOptions {
  script: ScriptData;
  /** No-response time before the character re-asks (flow parameter,
   *  not script data). Default 8000ms. */
  noResponseMs?: number;
  /** After this many re-asks, options reduce to two. Default 2. */
  reduceAfterReasks?: number;
  /** Reserved setting (US-020, decided 2026-12-16): how many times
   *  a waiting segment re-asks itself automatically after no
   *  response. Default 0 — no automatic repeats; the segment waits
   *  for parent confirmation or a manual replay tap, which is never
   *  limited by this setting. Raising the value later changes only
   *  the setting, not the flow logic. */
  maxReasks?: number;
  /** Called when a segment becomes current, e.g. to play its voice. */
  onSegment?: (segment: ScriptSegment, records: ChoiceRecord) => void;
  /** Called on a replay callback (bubble tapped): repeat the voice
   *  line. Replay never advances and never changes records. */
  onReplay?: (segment: ScriptSegment) => void;
  /** Called when the ending segment finishes. */
  onEnd?: (records: ChoiceRecord) => void;
}

export interface UseScriptFlowReturn {
  /** Segment currently playing; null before start. */
  current: Ref<ScriptSegment | null>;
  records: Ref<ChoiceRecord>;
  waitingFor: Ref<WaitingSignal | null>;
  practicePhase: Ref<PracticePhase>;
  /** How many times the current question has been re-asked. */
  reaskCount: Ref<number>;
  /** Options currently shown on a choice segment; reduced to two
   *  after repeated no-response. Empty outside choice segments. */
  visibleOptions: Ref<ChoiceOptionSegmentData[]>;
  /** Materials recorded so far on material segments. */
  materials: Ref<string[]>;
  start: () => void;
  reset: () => void;
  /** Child tapped an option or material. */
  select: (id: string) => void;
  /** Parent confirmation (practice) or continue press. */
  press: () => void;
  /** Replay callback: repeat voice, no advance, no record change. */
  replay: () => void;
  /** Character action finished performing. */
  actionDone: () => void;
  /** Material flight finished; material state updates now. */
  flightDone: () => void;
  /** Voice line finished. */
  speechDone: () => void;
}

/** Where a voice line comes from. Computer voice now; the recorded
 *  variant is reserved so callers do not change when recordings
 *  arrive. */
export type SpeechSource =
  | { kind: "tts"; text: string; zhuyin?: string }
  | { kind: "recording"; url: string };

export interface UseSpeechOptions {
  /** Speech rate; slow enough for a child. Default 0.85. */
  rate?: number;
  /** Preferred voice language. Default "zh-TW". */
  lang?: string;
}

export interface UseSpeechReturn {
  speaking: Ref<boolean>;
  /** Speak a line. Resolves true when it finishes, false when
   *  cancelled — a cancelled line never reports completion. */
  speak: (source: SpeechSource, options?: { rate?: number }) => Promise<boolean>;
  /** Speak zhuyin symbols lengthened and connected, for the
   *  demonstration that slides with the track. */
  speakZhuyin: (symbols: string[], word?: string) => Promise<boolean>;
  cancel: () => void;
}
