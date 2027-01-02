import type { ComputedRef, Ref } from "vue";

import type { ScriptData, ScriptScene } from "@/interfaces/flow";
import type { LocatedSegment, PlaybackLine } from "@/interfaces/playback";

/** Contracts between the layered player's modules (A22,
 *  decided 2027-01-02; this file is the type-level landing
 *  of US-113 T01). The player splits into five modules —
 *  load validation, the speech head, the playback flow,
 *  segment hosts, and scene presentation — with
 *  LayeredCartoon left as the integration layer that builds
 *  them and wires them together. Modules speak only to the
 *  shared playback state and to each other's interfaces
 *  from this file; they never import each other's
 *  implementations (the boundary is guarded by vue-tsc
 *  here and by the contract and import tests of US-120).
 *
 *  Nothing in this file is an implementation: each module's
 *  US (US-114 to US-118) builds the real thing against
 *  these shapes. */

// ----------------------------------------------------------------
// Shared playback state (A22 conclusion 3 and Q3 item 1)
// ----------------------------------------------------------------

/** The one playback state the integration layer creates and
 *  injects. It holds only facts every module needs; a
 *  segment module's internal state (a choice module's
 *  batches, a seek module's phase) stays inside that module
 *  and never enters this object.
 *
 *  Write authority, one writer per field:
 *  - currentId / current: the playback flow alone (a
 *    segment change happens only through its goTo).
 *  - records / recordLabels: the playback flow alone
 *    (segment modules send end notices; their hosts
 *    translate them into writeRecord / clearRecord calls).
 *  - moduleLine / lineDone: the speech head alone.
 *  - located: read-only for everyone; the integration
 *    layer builds it from the script and nobody writes it.
 *
 *  The line generation counter is the speech head's
 *  internal mechanism: it is registered here as belonging
 *  to the head, and deliberately not a field of this
 *  state — the head reports "superseded" as a speech
 *  outcome instead of exposing the counter. */
export interface SharedPlaybackState {
  located: ComputedRef<Map<string, LocatedSegment>>;
  currentId: Ref<string>;
  current: ComputedRef<LocatedSegment | null>;
  records: Ref<Record<string, string>>;
  recordLabels: Ref<Record<string, string>>;
  moduleLine: Ref<PlaybackLine | null>;
  lineDone: Ref<boolean>;
}

/** The same state as handed to a module that does not own
 *  a field: every field is a read-only view, so a consumer
 *  cannot write another module's facts even by accident.
 *  The owning module and the integration layer hold the
 *  mutable SharedPlaybackState. */
export interface SharedPlaybackStateView {
  located: ComputedRef<ReadonlyMap<string, LocatedSegment>>;
  currentId: Readonly<Ref<string>>;
  current: ComputedRef<LocatedSegment | null>;
  records: Readonly<Ref<Readonly<Record<string, string>>>>;
  recordLabels: Readonly<Ref<Readonly<Record<string, string>>>>;
  moduleLine: Readonly<Ref<PlaybackLine | null>>;
  lineDone: Readonly<Ref<boolean>>;
}

// ----------------------------------------------------------------
// Load validation (US-114; A22 Q3 item 2)
// ----------------------------------------------------------------

/** The only catalog ability validation is given: look an
 *  item up by id and learn its kind, or null when no such
 *  item exists. Validation never receives the whole
 *  catalog. */
export type CatalogKindLookup = (id: string) => string | null;

/** The catalog lookups validation is given, injected by
 *  the integration layer — validation never reaches into
 *  the catalog state itself. kindOf answers which kind an
 *  item is; hasMedia answers whether an item carries a
 *  named media (a picture, a pose) — the global checks ask
 *  the second question, not the first: a background or a
 *  pose is unregistered media, not a missing kind (the
 *  bundle gained hasMedia with the first implementation,
 *  US-114 T01, user-approved). */
export interface ValidationLookups {
  kindOf: CatalogKindLookup;
  hasMedia: (key: string, name: string) => boolean;
}

/** The validation module's single entry: a pure function
 *  with no state and no side effects. It runs the global
 *  checks (scene backgrounds, layer references) itself and
 *  dispatches segment-specific checks to each segment
 *  module's own validator. Returns the first error found,
 *  or null when the script may play; the integration layer
 *  calls it on load and on script change and owns the
 *  error screen. */
export type ValidateScript = (
  script: ScriptData,
  located: ReadonlyMap<string, LocatedSegment>,
  lookups: ValidationLookups,
) => string | null;

/** A segment module's own load check, registered with the
 *  validation module's dispatch table alongside the
 *  module's host (one registration per segment type; a
 *  missing row is a contract-test failure, US-120). The
 *  validator finds its own segments through the located
 *  index and returns the first error or null. */
export type SegmentValidator = (
  located: ReadonlyMap<string, LocatedSegment>,
  lookups: ValidationLookups,
) => string | null;

// ----------------------------------------------------------------
// Speech head (US-115; A22 Q3 item 3)
// ----------------------------------------------------------------

/** How one spoken line ended, as the head reports it. The
 *  generation comparison that decides "superseded" is the
 *  head's internal business; callers only ever see these
 *  three outcomes and decide advancement from them. */
export type SpeechOutcome = "finished" | "superseded" | "failed";

/** Resolve a speaker's catalog key to the display name the
 *  bubble shows. Injected by the integration layer (the
 *  names no longer live inside the player); a key with no
 *  name resolves to the key itself. */
export type SpeakerNameLookup = (speakerKey: string) => string;

/** The speech head: it plays one line at a time and minds
 *  the bubble. It only reports outcomes — it never advances
 *  the flow and never calls goTo. Segment-level routing
 *  (which line a segment speaks next) is the playback
 *  flow's business, not the head's. */
export interface SpeechHead {
  /** Play a segment's own line (a recording when the line
   *  carries one, the computer voice otherwise) and report
   *  how it ended. */
  speak: (line: PlaybackLine) => Promise<SpeechOutcome>;
  /** Play a segment module's line. Whether the line stays
   *  on the bubble after it ends (sticky) is the calling
   *  module's nature, passed here; the head owns the
   *  playing and the clearing. */
  playModuleLine: (
    line: PlaybackLine,
    options?: { sticky?: boolean; after?: () => void },
  ) => void;
  /** Put a line on the bubble without playing it (a
   *  standing prompt the child can tap to hear again). */
  setLine: (line: PlaybackLine) => void;
  /** Take the current line off the bubble (the flow calls
   *  this on a segment change). */
  clearLine: () => void;
  /** Supersede whatever is playing: its speak promise
   *  settles as "superseded" and it will not advance
   *  anything. */
  invalidate: () => void;
  /** Replay the line currently on the bubble. A segment
   *  module's own replay (when it has one) is decided by
   *  its host, which calls this only for the default. */
  replayCurrent: () => void;
  /** Arm the first-tap rescue for a line whose autoplay
   *  was refused, owned by the given segment id. */
  armTapReplay: (ownerId: string) => void;
  disarmTapReplay: () => void;
  /** The integration layer forwards the child's first tap
   *  here; the head decides whether a rescue is armed. */
  handleFirstTap: () => void;
  /** Whether the current segment's line has finished —
   *  written by the head alone (it resets the flag when a
   *  new segment's line starts). */
  readonly lineDone: Readonly<Ref<boolean>>;
  /** The bubble's current text and speaker, derived by the
   *  head (a module line first, otherwise the segment's
   *  own line). */
  readonly bubbleText: ComputedRef<string>;
  readonly bubbleSpeaker: ComputedRef<string>;
}

// ----------------------------------------------------------------
// Playback flow (US-116; A22 Q3 item 4)
// ----------------------------------------------------------------

/** The playback flow: the hub that decides which segment
 *  plays, where it goes next, and how records are written.
 *  Only four doors face outward; entering a segment, the
 *  per-type dispatch and the segment-line routing are its
 *  internal business. The host table is injected by the
 *  integration layer — the flow knows hosts only by the
 *  SegmentHostCore shape, never by a concrete segment. */
export interface PlaybackFlow {
  /** Start playing the script's first segment. When to
   *  call this (mount timing) is the integration layer's
   *  decision. */
  start: () => void;
  /** The only way to change segments: the leaving
   *  segment's cleanup, the head's clearLine and
   *  invalidate, the current-segment swap and the new
   *  segment's entry happen inside, in one go. A target
   *  that does not exist or is already current does
   *  nothing. */
  goTo: (segmentId: string) => void;
  /** The only pen that writes records: a segment host
   *  translates its module's end notice into this call
   *  (value plus the label the record's placeholders
   *  fill with). */
  writeRecord: (key: string, value: string, label?: string) => void;
  /** The only pen that clears a record (the seek swap
   *  path, through its host). */
  clearRecord: (key: string) => void;
  readonly current: ComputedRef<LocatedSegment | null>;
  readonly showContinue: ComputedRef<boolean>;
  readonly recordLabels: Readonly<Ref<Readonly<Record<string, string>>>>;
}

// ----------------------------------------------------------------
// Segment hosts (US-117; A22 Q3 item 5)
// ----------------------------------------------------------------

/** What every host factory is given — and nothing else:
 *  the flow's doors and the head's doors. A host never
 *  receives the whole state, another host, or the scene
 *  presentation; the catalog and dialogue lookups its
 *  segment needs come from the services layer, as they do
 *  today. */
export interface SegmentHostDeps {
  flow: PlaybackFlow;
  head: SpeechHead;
}

/** The shape every host shares: the flow calls enter when
 *  it hands the host's segment over and leave when it
 *  takes it away, without knowing which segment it is.
 *  A concrete host adds its segment's view state and
 *  handlers on top of this core (the per-segment faces in
 *  playback.ts); its work is only translation — module end
 *  notices into flow calls, module speech requests into
 *  head calls, module state into view inputs — plus the
 *  replay decision (ask its own module first, fall back
 *  to the head's default replay). */
export interface SegmentHostCore {
  enter: () => void;
  leave: () => void;
}

/** Every host is built by a factory of this shape and
 *  registered in the flow's host table together with its
 *  module's SegmentValidator (one registration per
 *  segment type; a missing row is a contract-test
 *  failure, US-120). */
export type SegmentHostFactory<THost extends SegmentHostCore = SegmentHostCore> =
  (deps: SegmentHostDeps) => THost;

// ----------------------------------------------------------------
// Scene presentation (US-118; A22 Q3 item 6)
// ----------------------------------------------------------------

/** The stage group of the presentation's inputs: the
 *  current scene with its raw layer data, plus the
 *  catalog lookup the layer resolution works through
 *  (media resolution itself stays in services /
 *  catalogMedia). */
export interface SceneStageInput {
  scene: ScriptScene;
  catalogKind: CatalogKindLookup;
}

/** The bubble group of the presentation's inputs: the
 *  speech head's read-only current line, handed in as
 *  plain values. */
export interface SceneBubbleInput {
  text: string;
  speaker: string;
}

/** The four input groups the presentation's single outer
 *  interface receives. The interaction group — the
 *  per-segment data that lives on the layers (which
 *  layers are option cards, their states, their pick
 *  handlers), assembled by the segment's host — is
 *  finalized by US-118 T01 in its own brief, so it stays
 *  a parameter here. Segment views themselves arrive as
 *  slots, not data. Not the presentation's business:
 *  picture preloading, the parent controls and the error
 *  screen all stay with the integration layer. */
export interface ScenePresentationInputs<TInteraction = unknown> {
  stage: SceneStageInput;
  interaction: TInteraction;
  bubble: SceneBubbleInput;
}

/** The only events the presentation sends out: a layer
 *  pick and a stage tap, both to the integration layer,
 *  which forwards them. The presentation never calls the
 *  flow, the head or a host itself. */
export interface ScenePickEvent {
  layerId: string;
}

export type ScenePickHandler = (event: ScenePickEvent) => void;
export type SceneTapHandler = () => void;
