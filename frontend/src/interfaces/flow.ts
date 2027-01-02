/**
 * Flow domain contract (tracker task T24). The flow is the player's
 * state machine: which segment is playing, when to stop and ask, and
 * how the child's choices change the story. Components only receive
 * state and report events; the flow is the only place story state
 * lives.
 *
 * Decisions (2026-12-15, shape revised 2026-12-16 R2a, resolution
 * wired 2026-12-16 R2b — resolution is centralised in the flow:
 * record-mapped practice words, prop/effect parameter filling,
 * placeholder labels, derivations, scene and centre-prop state;
 * components and the assembly page only receive resolved state):
 * - Script data is cut into scenes; each scene holds a forward
 *   segment list. Each segment carries its own `next`; a choice
 *   segment's options each carry theirs. Branching and convergence
 *   form a DAG shape. Re-asking, retrying, and replaying are
 *   callbacks handled by the flow — they never appear as back-edges
 *   in the data and do not form a cyclic graph.
 * - A scene carries the persistent stage setting (background,
 *   stage mode, characters present, step label); a segment carries
 *   what changes (speaker and action, centre prop, effects). A
 *   segment that does not name a prop keeps the previous segment's
 *   prop; `prop: null` clears it.
 * - Every catalog item — word, prop, background, character,
 *   effect — is referenced by a stable id. Script data stores ids
 *   and mappings only, so the same ids can later key catalog
 *   tables in the backend DB without changing the script shape.
 * - A practice round is a segment type, not a component. Its rhythm
 *   (demonstrate, stop and practise, parent confirms, story reacts)
 *   lives in useScriptFlow, so any script that marks a segment as
 *   practice gets the same rhythm. Practice fields stay generic
 *   (word reference, demonstration mode, confirmation), never one
 *   situation's content, so the conversion layer (Backlog US-019) can
 *   target segment types as its catalog.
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

/** Who is speaking or acting, by UUID catalog id (characterIds
 *  in catalogKeys). The assembling page maps ids to components. */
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

/** A value taken from the choice record at play time, e.g. a prop
 *  parameter that follows the child's sauce choice. The flow
 *  resolves these references when the segment is entered (R2b). */
export interface RecordRef {
  fromRecord: string;
}

/** A prop parameter: a literal catalog id, or a record reference
 *  resolved when the segment plays. */
export type PropParamValue = string | RecordRef;

/** Centre-stage prop for a segment: catalog id plus parameters,
 *  e.g. `{ id: propIds.snack, params: { kind: { fromRecord: "product" },
 *  sauce: { fromRecord: "sauce" } } }`. Components render the id;
 *  script data never carries drawing instructions. */
export interface PropRef {
  id: string;
  params?: Record<string, PropParamValue>;
}

/** One-shot effect triggered when a segment is entered, e.g.
 *  hearts, confetti, or a slogan whose text rides in `params`.
 *  Persistent ambience (snow, heat shimmer) belongs to the scene's
 *  stage mode, not here. */
export interface EffectRef {
  id: string;
  params?: Record<string, PropParamValue>;
}

/** A centre prop after the flow resolved its parameters against
 *  the choice record (R2b). Components receive plain values. */
export interface ResolvedProp {
  id: string;
  params: Record<string, string>;
}

/** An effect after parameter resolution (R2b). The flow exposes
 *  the current segment's effects as state; the effect layer
 *  renders them (R5). */
export interface ResolvedEffect {
  id: string;
  params: Record<string, string>;
}

interface SegmentBase {
  id: string;
  /** Centre prop change for this segment. Omitted keeps the
   *  previous segment's prop; null clears the centre stage. */
  prop?: PropRef | null;
  /** Effects triggered on entering this segment. */
  effects?: EffectRef[];
}

/** A character speaks; the flow advances when the voice finishes.
 *  Text may reference recorded choices and derivations as `{key}`
 *  placeholders, filled with the declared label at play time (for
 *  example a recap line naming what the child wanted, chose, and
 *  got). The flow tracks each record's label for filling (R2b). */
export interface LineSegment extends SegmentBase {
  type: "line";
  speaker: SpeakerId;
  /** Spoken aloud; small text is for the co-viewing parent. */
  text: string;
  /** Pre-generated recording key (layered player line audio
   *  registry); omitted means computer voice. */
  audio?: string;
  zhuyin?: string;
  /** Character action catalog id while speaking. */
  action?: string;
  next: NextTarget;
}

/** The base every choice option carries (US-105): identity, the
 *  record label and the display text. The two kinds below split
 *  on how the option refers to its target, never on how it looks —
 *  a card's display stays layered (picture + text + zhuyin may
 *  all show at once). */
export interface ChoiceOptionBase {
  id: string;
  /** Name spoken aloud; also the label `{key}` placeholders fill. */
  name: string;
  /** The option's own display text: what the parent panel lists
   *  and what a text card shows. Not a fallback for `name` — each
   *  field does its own job. Distinct from `zhuyin`, which
   *  annotates the word this choice leads to practising. */
  text: string;
  /** Large zhuyin shown under the picture (R4b, prototype choice
   *  cards): the word this choice leads to practising. Optional —
   *  choices without a word (outfits) show none. */
  zhuyin?: string;
  /** Story events picking this option unlocks (B4c; missing means it
   *  unlocks nothing). Only options that enact the event carry it. */
  unlockEventIds?: string[];
  next: NextTarget;
}

/** An option that IS a catalog item (US-105): the anchor card,
 *  the egg tart, the outfit. Its picture comes from the item's
 *  media; backtracking and seek resolution follow `itemId`. */
export interface ItemChoiceOption extends ChoiceOptionBase {
  kind: "item";
  /** Catalog id of the item this option is. */
  itemId: string;
}

/** An option the script authors as text (US-105): a behaviour in
 *  the park episode, a spoken answer. It has no catalog target;
 *  `pictureId` is a decorative picture only, may be omitted, and
 *  nothing ever resolves through it. */
export interface TextChoiceOption extends ChoiceOptionBase {
  kind: "text";
  /** Decorative prop catalog id, rendered by PropPicture. */
  pictureId?: string;
}

export type ChoiceOptionSegmentData =
  | ItemChoiceOption
  | TextChoiceOption;

/** The catalog id of the picture an option shows, whichever
 *  field carries it: the item itself for an item option, the
 *  decorative picture for a text option. Undefined when the
 *  option shows no picture. This is also the id a scene layer
 *  carries for the option's card (a picture layer's id is the
 *  catalog item it shows). */
export function choiceOptionPictureId(
  option: ChoiceOptionSegmentData,
): string | undefined {
  return option.kind === "item" ? option.itemId : option.pictureId;
}

/** A character asks; the child taps a picture option. The choice is
 *  recorded under `recordAs` so later segments can branch on it,
 *  recap it, or derive the finished product from it. */
/** A side line attached to a choice segment: spoken by its own
 *  speaker with its own recording, shown on the bubble while it
 *  plays, without becoming a segment of its own (the option
 *  cards it talks about belong to the choice segment). */
export interface ChoiceSideLine {
  speaker: SpeakerId;
  text: string;
  /** Pre-generated recording key; omitted means computer voice. */
  audio?: string;
}

/** In-segment answering (A19, US-069 S4 T05): a choice segment
 *  that carries this declaration keeps picks inside the segment
 *  instead of ending on the first pick. A pick is judged against
 *  the round's answer: a wrong pick plays `wrongLine` and exposes
 *  `wrongEffects` and stays; a correct pick plays `correctLine`,
 *  exposes `correctEffects` and marks the segment answered; the
 *  segment ends only when the child picks the continuation the
 *  view offers, which the view reports through the module's
 *  finish() — and that finishing pick is the only one recorded.
 *  In-segment attempts never reach the core records, so
 *  derivations keep reading only the recorded finishing pick.
 *  A segment without this declaration behaves exactly as before.
 *  The answer is the declared `answerOptionId` for a static
 *  segment; a segment whose rounds deal a fresh answer each
 *  round (US-069 S4) leaves it unset and its round owner sets
 *  the answer through the module's setCurrentAnswer instead. */
export interface ChoiceInSegmentAnswering {
  /** The correct option id for a static segment. Must name one
   *  of the segment's options; the load check fails loudly when
   *  it does not. Omit for per-round answers (setCurrentAnswer). */
  answerOptionId?: string;
  /** Line played on a wrong pick; omitted means the wrong pick
   *  is silent (feedback may ride on effects or on a per-target
   *  line the round owner plays itself, as in US-069 S4). */
  wrongLine?: ChoiceSideLine;
  /** Line played on the correct pick, before the view offers
   *  the continuation. */
  correctLine?: ChoiceSideLine;
  /** Effects the module exposes as the current answer feedback
   *  after a wrong pick; the presentation layer renders them. */
  wrongEffects?: EffectRef[];
  /** Effects exposed after the correct pick. */
  correctEffects?: EffectRef[];
}

export interface ChoiceSegment extends SegmentBase {
  type: "choice";
  speaker: SpeakerId;
  prompt: string;
  /** In-segment answering declaration (A19); its presence is
   *  the opt-in. See ChoiceInSegmentAnswering. */
  inSegmentAnswering?: ChoiceInSegmentAnswering;
  /** Round play inside the segment (US-069 S4 T06): the name
   *  of a round strategy in the registry
   *  (composables/cartoon/strategyRegistry), which makes the
   *  segment's picks run as rounds — the module deals batches,
   *  the strategy picks each round's target and supplies its
   *  prompt recording, wrong-pick line and correct-pick line,
   *  and the child ends the segment from the answered state.
   *  Only meaningful together with inSegmentAnswering (the
   *  choice module enforces the pairing at load); an unknown
   *  strategy name is a data error and fails loudly at load —
   *  there is no default round strategy. Segments without it
   *  play exactly as before. */
  roundStrategy?: string;
  /** The line played at the start of every round, right
   *  before the round's prompt recording (a side line, so it
   *  never replaces the segment prompt on the bubble's
   *  replay path). Round segments only. */
  roundLeadIn?: ChoiceSideLine;
  /** The line played once a round is answered, while the
   *  child chooses between another round and finishing the
   *  segment (for example "還要再找一個嗎？"). Round segments
   *  only. */
  afterCorrectLine?: ChoiceSideLine;
  /** Pre-generated recording key for the prompt (layered player
   *  line audio registry); omitted means computer voice. */
  audio?: string;
  /** Optional line played when the choice opens, after the
   *  option cards settle and before the prompt; the cards stay
   *  untappable until it finishes (US-069 S2 revision: Buzto
   *  points out the three cards before Mimi asks). */
  leadIn?: ChoiceSideLine;
  /** Optional line played when 換一批 actually swaps to a next
   *  batch. When no batch remains, this line is not played;
   *  exhaustedLine plays instead. */
  reshuffleLine?: ChoiceSideLine;
  /** Line played when 換一批 runs out of batches: the cards
   *  stay and the speaker says so. Required on segments whose
   *  batching strategy deals more than one batch, and the
   *  layered player fails the load without it there: the
   *  message lives in the script data, not in the player
   *  (US-082 item 2, US-080 T04; the requirement narrowed to
   *  batching segments in US-080 T07b, where batching became
   *  a named strategy — a segment that never swaps batches
   *  has no 換一批 button and never reaches this line). */
  exhaustedLine?: ChoiceSideLine;
  /** How the segment's options are dealt into batches, by
   *  named strategy (strategyRegistry): "all" deals every
   *  option in one batch; "zhuyin-grouped" deals the US-069
   *  pick-a-symbol batches. The module never picks a shape
   *  itself; an unknown name fails the load loudly. */
  batchingStrategy: string;
  /** Title of the parent designate panel. The panel exists
   *  only on segments that carry this field: its presence is
   *  the flag, and the wording lives in the script data, not
   *  in the player. */
  parentPanelTitle?: string;
  zhuyin?: string;
  /** Record key for the chosen option id, e.g. "want", "method". */
  recordAs: string;
  options: ChoiceOptionSegmentData[];
}

/** One entry in a script's word table: the familiar word, the
 *  units the track shows (zhuyin symbols, letters, numbers), and
 *  the prop catalog id of its picture. Keyed by word id in
 *  ScriptData.words; the same ids later key the DB word table. */
export interface WordEntry {
  word: string;
  symbols: string[];
  pictureId?: string;
}

/** Which word a practice segment practises: a fixed word id, or a
 *  mapping from a recorded choice to word ids (the practised word
 *  follows what the child chose). The flow resolves the mapping
 *  against the record (R2b). */
export type PracticeWordRef =
  | { wordId: string }
  | { fromRecord: string; map: Record<string, string> };

/** A practice round as a segment type. `demo` demonstrates first,
 *  then stops for the child; `challenge` skips the demonstration
 *  (ending challenge). Confirmation is by the co-viewing parent. */
export interface PracticeSegment extends SegmentBase {
  type: "practice";
  speaker: SpeakerId;
  prompt: string;
  word: PracticeWordRef;
  mode: "demo" | "challenge";
  next: NextTarget;
}

/** The child seeks the symbol hidden in the picked card's anchor
 *  artwork (US-069 S3): a glyph card stands beside the enlarged
 *  image card as the only symbol reference, and the child taps the
 *  part of the artwork whose shape matches the glyph. The shared
 *  sentence patterns live here as templates with {glyph} and
 *  {word} placeholders; the per-symbol data (anchor word, hotspot,
 *  reaction line, recordings) lives in the anchor card's catalog
 *  data (US-087) because it belongs to the artwork, not to one
 *  script. Wrong
 *  taps are feedback inside the segment (first tap: try-again
 *  line; second: the hotspot glows and the hint line plays), never
 *  branches in the data. */
/** One candidate of a choice segment as the choice module
 *  presents it to its view: the option's identity, its display
 *  text and name, and its picture when it has one, already
 *  resolved. The view renders candidates and reports option
 *  ids back; it never sees segment data or the catalog. */
export interface ChoiceCandidate {
  optionId: string;
  name: string;
  /** Display text (US-105): the parent panel's primary content. */
  text: string;
  pictureUrl?: string;
}

/** A seek segment's presentation, neutralised: the picture
 *  to search and where the target hides in it, as geometry
 *  and resolved URLs. The seek module builds this from
 *  whatever data its usage keeps; the seek view renders it
 *  without knowing what is being looked for — the reference
 *  card and the revealed mark are the usage's own, supplied
 *  through the view's slots. */
export interface SeekPresentation {
  picture: { src: string; label: string };
  /** Hotspot rectangle, percent of the picture box. */
  hotspot: { x: number; y: number; w: number; h: number };
  /** Spoken description of the hotspot for assistive tech. */
  hotspotLabel: string;
  /** Where the found mark floats up, percent of the picture
   *  box, with its stretch. */
  reveal: { x: number; y: number; scaleX: number; scaleY: number };
  glow: boolean;
  found: boolean;
}

export interface SeekSegment extends SegmentBase {
  type: "seek";
  speaker: SpeakerId;
  /** Record key holding the choice option id picked earlier. */
  fromRecord: string;
  wrongOnceText: string;
  wrongOnceAudio?: string;
  wrongTwiceText: string;
  wrongTwiceAudio?: string;
  /** Named wrong-tap feedback strategy, resolved through the
   *  strategy registry (US-082 item 1, US-080 T06): the data
   *  names the behaviour shape, the registry holds the
   *  implementation. A missing or unknown name is a load error
   *  — there is no default strategy. */
  feedbackStrategy: string;
  /** Parameters for the named strategy, when it takes any; the
   *  first batch of strategies takes none. */
  feedbackStrategyParams?: Record<string, string | number>;
  /** Optional parent action in the seek done state (US-083):
   *  a "swap this card" button that plays this line, then
   *  returns to the choice segment that recorded fromRecord so
   *  a new card can be picked. Omitted means no swap button. */
  swapLine?: ChoiceSideLine;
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
  /** Optional pre-generated recording key, like a line's
   *  (US-090/US-093 joint brief, Q01): additive under
   *  formatVersion 1 — a reaction without one is spoken by
   *  computer voice. Reactions carrying zhuyin content need
   *  the recorded path because computer-voice tones are
   *  unresolved (US-028). */
  audio?: string;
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
  | SeekSegment
  | PracticeSegment
  | MaterialSegment
  | ReactionSegment
  | EndingSegment;

/** Segment-type checklist (US-080 T07a): the single list the
 *  definition above, the load checks and the players' handlers
 *  are checked against. The layered player implements line,
 *  choice, seek and ending; practice, material and reaction
 *  are defined here and handled by the first-generation player
 *  only — their layered-player modules are US-092, US-091 and
 *  US-090. A script segment whose type has no handler in the
 *  playing player is a load-time concern (US-085), not a
 *  silent stop. */
export const SEGMENT_TYPES = [
  "line",
  "choice",
  "seek",
  "practice",
  "material",
  "reaction",
  "ending",
] as const satisfies readonly ScriptSegment["type"][];

export const LAYERED_PLAYER_SEGMENT_TYPES = [
  "line",
  "choice",
  "seek",
  "reaction",
  "ending",
] as const satisfies readonly ScriptSegment["type"][];

/** One scene: the persistent stage setting plus its segments.
 *  Entering a scene sets the stage once; segments inside only
 *  carry what changes. */
/** One raster layer of a layered scene (US-069 option B):
 *  a character pose or a picture at a stage position, sizes in
 *  percent of stage height, x/y the layer centre in percent. */
export interface SceneLayer {
  kind: "character" | "picture";
  /** Character or picture catalog id. */
  id: string;
  /** Character pose name (character layers). */
  pose?: string;
  x: number;
  y: number;
  /** Presented height, percent of the stage. Omitted means the
   *  height is derived at playback from the item's baseHeight
   *  and the scene's framingScale (A20 / US-109 T03); a layer
   *  whose item carries no baseHeight still writes it directly,
   *  as every current layer does. */
  height?: number;
  rotation?: number;
}

export interface ScriptScene {
  id: string;
  /** Background UUID catalog id (backgroundIds: kitchen, garden). */
  backgroundId: string;
  /** Stage mode UUID catalog id (stageModeIds: warm, cool,
   *  magic, garden; colour and persistent ambience). */
  stageMode: string;
  /** Characters present in this scene, by catalog id. */
  characters: SpeakerId[];
  /** Parent-facing progress step label for this scene. */
  stepLabel?: string;
  /** Framing scale: the multiplier converting world-unit sizes
   *  (a prop's baseHeight) into stage-relative presented sizes
   *  for this scene. Omitted means the scene's layers size
   *  themselves directly, as every current scene does. */
  framingScale?: number;
  /** Story events this scene holds; missing means none. */
  eventIds?: string[];
  /** Raster layers for the layered player; present only on
   *  scenes of a `layered` script. */
  layers?: SceneLayer[];
  segments: ScriptSegment[];
}

/** A declared derivation: the script states how a recorded choice
 *  maps to an outcome record (for example the chosen method
 *  determines the finished product), and the player computes it
 *  from this table instead of hardcoding situation logic. `labels`
 *  names each outcome for `{key}` placeholder filling. The flow
 *  computes derivations whenever a record changes (R2b). */
export interface Derivation {
  /** Record key the outcome is stored under, e.g. "product". */
  recordAs: string;
  /** Record key the outcome is derived from, e.g. "method". */
  fromRecord: string;
  /** Source value -> outcome id. */
  map: Record<string, string>;
  /** Outcome id -> spoken label. */
  labels?: Record<string, string>;
}

/** One slot of an association record's mapping table: the slot
 *  key (episode-defined, unique within the record), the prop
 *  placed in it, and its placement order. */
export interface ScriptAssociationMappingEntry {
  slot: string;
  propId: string;
  order: number;
}

/** A script-by-item association record (A20-3): data bound to
 *  the whole script about one main item, keyed in ScriptData by
 *  that item's catalog id. The one standard field so far is the
 *  mapping table — the first case is the house blueprint in
 *  《波波來了》: which block goes into which slot, in which
 *  order. Identities the table assigns (which block is the roof
 *  block) are derived from it at the point of use, never stored
 *  separately; per-appearance data (position, size scale, initial
 *  state) is scene layer data, not an association. */
export interface ScriptAssociation {
  mapping: ScriptAssociationMappingEntry[];
}

/** One situation as the player eats it: scenes of segments, a word
 *  table, and declared derivations. All catalog is referenced
 *  by id so the shape can move to backend DB tables unchanged. */
export interface ScriptData {
  id: string;
  title: string;
  /** "layered" renders through the raster layer player (US-069
   *  option B); omitted is the original component player. */
  presentation?: "layered";
  /** First segment id. */
  start: string;
  /** Word table, by word id. */
  words: Record<string, WordEntry>;
  derivations?: Derivation[];
  /** Association records, by main item id; present only when the
   *  episode gives an item script-level settings. */
  associations?: Record<string, ScriptAssociation>;
  scenes: ScriptScene[];
}

/** Resolve a practice segment's word against the word table and
 *  the choice record (R2b): a fixed word id reads the table
 *  directly; a record mapping follows what the child chose (for
 *  example the finished-product word follows the method record).
 *  Returns undefined when the record has no value yet or the
 *  mapping has no entry for it — load-time validation guarantees
 *  every referenced word id exists in the table. */
export function resolvePracticeWord(
  words: Record<string, WordEntry>,
  segment: PracticeSegment,
  records: ChoiceRecord,
): WordEntry | undefined {
  if ("wordId" in segment.word) return words[segment.word.wordId];
  const value = records[segment.word.fromRecord];
  const wordId = value ? segment.word.map[value] : undefined;
  return wordId ? words[wordId] : undefined;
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
  /** Picture ids the frontend can render (the propPictures
   *  registry). When given, load-time validation rejects a script
   *  whose option pictures or centre props reference an unknown
   *  picture id, instead of silently showing a placeholder (R2b).
   *  Word-table picture ids are validated too since R4b renders
   *  the practice picture. */
  knownPictureIds?: readonly string[];
  /** Background ids the frontend can render (the sceneBackgrounds
   *  registry). When given, load-time validation rejects a script
   *  whose scene references an unknown backgroundId, naming it,
   *  instead of silently playing another background (issue #56). */
  knownBackgroundIds?: readonly string[];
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
  /** Scene the current segment belongs to (background, stage
   *  mode, characters present, step label); null before start. */
  scene: Ref<ScriptScene | null>;
  records: Ref<ChoiceRecord>;
  /** Spoken label per record key, for `{key}` placeholder filling:
   *  the chosen option's name, or a derivation outcome's declared
   *  label. Records without a label fill with their raw value. */
  recordLabels: Ref<ChoiceRecord>;
  /** Word the current practice segment practises, resolved from
   *  the record; undefined outside practice segments. */
  practiceWord: Ref<WordEntry | undefined>;
  /** Centre-stage prop with parameters resolved; a segment that
   *  does not name a prop keeps the previous segment's, `prop:
   *  null` clears it. Null when the centre stage is empty. */
  centreProp: Ref<ResolvedProp | null>;
  /** Effects triggered by entering the current segment, parameters
   *  resolved; rendered centrally by the effect layer (R5). */
  effects: Ref<ResolvedEffect[]>;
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
  /** Parent sound toggle (R5): muted lines keep their pacing
   *  (a timed pause) but make no sound, so the flow advances
   *  exactly as it would with voice. */
  muted: Ref<boolean>;
  toggleMuted: () => void;
  /** Speak a line. Resolves true when it finishes, false when
   *  cancelled — a cancelled line never reports completion. */
  speak: (source: SpeechSource, options?: { rate?: number }) => Promise<boolean>;
  /** Speak zhuyin symbols lengthened and connected, for the
   *  demonstration that slides with the track. */
  speakZhuyin: (symbols: string[], word?: string) => Promise<boolean>;
  cancel: () => void;
}
