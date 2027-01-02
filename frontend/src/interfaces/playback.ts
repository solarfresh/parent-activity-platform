import type { ZhuyinSymbol } from "@/interfaces/zhuyin";
import type { ScriptScene, ScriptSegment } from "@/interfaces/flow";

/** Player contracts between the layered player's core and
 *  its segment modules (US-080; types gathered here in T07d
 *  under the 2026-12-25 placement convention). The modules
 *  meet the core only at the manual's three hooks: enter()
 *  when the core hands a module its segment, the endSegment
 *  notice when it finishes, and leave() when the core takes
 *  the segment away. */

/** A segment located in its scene. */
export interface LocatedSegment {
  scene: ScriptScene;
  segment: ScriptSegment;
}

/** A line a segment module asks the player core to play on
 *  the bubble. Playback itself — speech, the line-generation
 *  guard — stays with the core's playback head. Whether the
 *  line stays on the bubble after it ends is the module's
 *  nature, declared where the core wires the module up:
 *  choice side lines clear themselves, seek lines stay until
 *  the module replaces them. */
export interface PlaybackLine {
  speakerId: string;
  text: string;
  /** Recording key on the speaker's catalog item, resolved by
   *  the core through the catalog media service. */
  audioKey?: string;
  /** A recording URL the module already resolved (US-112 T03):
   *  lines read through the dialogue line module carry their
   *  item's own audio URL. The core prefers this over audioKey;
   *  with neither, the line is spoken by the computer voice. */
  audioUrl?: string | null;
}

/** What the player core lends the choice module. Inside the
 *  hooks the module owns the choice segment's state and
 *  handlers; records and advancement belong to the core and
 *  are only ever requested through the end notice — the
 *  module never navigates or writes records itself. */
export interface ChoiceSegmentHost {
  current: () => LocatedSegment | null;
  playSideLine: (line: PlaybackLine, after?: () => void) => void;
  /** Speak the current segment's prompt; the module calls
   *  this once a lead-in finishes. */
  speakPrompt: () => void;
  /** The end notice carries facts only — which option was
   *  picked, under which record key. Where the flow goes next
   *  is the core's business: it reads the continuation from
   *  the segment data itself (a plain next advances; a branch
   *  rule is evaluated by the core, US-089). */
  endSegment: (end: { recordAs: string; optionId: string }) => void;
  /** Whether a module line is currently on the bubble;
   *  option cards stay untappable while one plays. */
  sideLineActive: () => boolean;
  /** Play a bare recording by its key on the current
   *  segment's speaker catalog item (the round prompt of a
   *  round segment, US-069 S4 T07). Optional in the contract:
   *  the assembly wiring lands with the round presentation
   *  (T08); until then the choice module reports a missing
   *  wiring loudly, naming the segment, instead of playing
   *  nothing silently. */
  playRecording?: (audioKey: string) => void;
}

/** What the player core lends the reaction module. The
 *  module's whole job is resolution: at enter it fills its
 *  segment's text from the records and hands the finished
 *  line to the core, whose line machinery (bubble, speech,
 *  continuation, replay) plays it exactly like a line
 *  segment's own line. */
export interface ReactionSegmentHost {
  current: () => LocatedSegment | null;
  records: () => Record<string, string>;
  /** The label each record key fills `{key}` placeholders
   *  with — the chosen option's name. */
  recordLabels: () => Record<string, string>;
  /** Hand the resolved line to the core, which holds module
   *  lines and plays this one as the segment's line. */
  setLine: (line: PlaybackLine) => void;
}

/** Seek segment phases (US-069 S3). The seek segment runs
 *  its own line sequence — reaction, intro, wrong-tap
 *  feedback, found, guide — so the bubble follows the
 *  module's line while it is active. */
export type SeekPhase =
  | "reaction"
  | "intro"
  | "seeking"
  | "feedback"
  | "found"
  | "guide"
  | "done";

/** What the player core lends the seek module. Inside the
 *  hooks the module owns the seek segment's state and
 *  handlers; records and advancement belong to the core —
 *  the module never navigates, writes records or touches
 *  another module itself. */
export interface SeekSegmentHost {
  current: () => LocatedSegment | null;
  playLine: (line: PlaybackLine, after?: () => void) => void;
  /** Put a line on the bubble without playing it: after
   *  wrong-tap feedback, the intro line returns as the
   *  standing prompt the child can tap to hear again. */
  showLine: (line: PlaybackLine) => void;
  /** Replay a standalone recording by its audio key (the
   *  revealed glyph replays the symbol's own sound). */
  playRecording: (audioKey: string) => void;
  records: () => Record<string, string>;
  /** The zhuyin symbol an earlier choice option stands for,
   *  or null when the option names no symbol card. */
  symbolForOption: (optionId: string) => ZhuyinSymbol | null;
  pictureRegistered: (key: string) => boolean;
  /** Resolve a card picture to its URL and label for the
   *  presentation; only called once the load check above
   *  has passed, so the picture is known to be registered. */
  pictureFor: (key: string) => { src: string; label: string };
  /** The end notice carries facts only — the swap happened,
   *  and this is the record it puts back. Where the flow goes
   *  is the core's business: it clears the record and returns
   *  to the segment that recorded it, resolved from the
   *  segment data by the core. */
  endSegment: (end: { clearRecordKey: string }) => void;
}
