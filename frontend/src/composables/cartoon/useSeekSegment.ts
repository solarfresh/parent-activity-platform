import { computed, ref } from "vue";

import { seekFeedbackStrategies } from "@/composables/cartoon/strategyRegistry";
import type { ZhuyinSymbol } from "@/constants/zhuyinSymbols";
import type {
  ScriptScene,
  ScriptSegment,
  SeekPresentation,
  SeekSegment,
} from "@/interfaces/flow";

/** Seek module constants (US-080 T05): the seek segment's own
 *  layout values live with the module. The card pair's position
 *  and the glyph sizes are read by SeekSegmentView from here, so
 *  the numbers have one home. */
export const SEEK_CONSTANTS = {
  /** Card pair centre height, percent of the stage. */
  cardTopPct: 46,
  /** Card height, percent of the stage; the boxes keep the
   *  artwork's 4:5 aspect so hotspot percentages map onto the
   *  picture itself. */
  cardHeightPct: 52,
  /** Glyph card centre, percent of stage width. */
  glyphCardLeftPct: 31,
  /** Image card centre, percent of stage width. */
  imageCardLeftPct: 62,
  /** Glyph size on the glyph card, as a ratio of stage width. */
  glyphFontRatio: 0.16,
  /** Floated glyph size after a find, ratio of stage width. */
  revealedGlyphFontRatio: 0.072,
} as const;

/** A line the seek module asks the player core to play on the
 *  bubble. Playback itself — speech, the line-generation guard —
 *  stays with the core's playback head (US-080 T04 precedent);
 *  unlike a choice side line, a seek line stays on the bubble
 *  until the module replaces it. */
export interface SeekPlaybackLine {
  speakerId: string;
  text: string;
  audioKey?: string;
}

interface LocatedLike {
  scene: ScriptScene;
  segment: ScriptSegment;
}

/** What the player core lends the seek module. The module
 *  meets the core only at the manual's three hooks (US-080
 *  T07a): enter() when the core hands it the segment, the
 *  endSegment notice when it finishes, and leave() when the
 *  core takes the segment away. Inside those hooks the module
 *  owns the seek segment's state and handlers; records and
 *  advancement belong to the core — the module never navigates,
 *  writes records or touches another module itself. */
export interface SeekSegmentHost {
  current: () => LocatedLike | null;
  playLine: (line: SeekPlaybackLine, after?: () => void) => void;
  /** Replay a standalone recording by its audio key (the
   *  revealed glyph replays the symbol's own sound). */
  playRecording: (audioKey: string) => void;
  records: () => Record<string, string>;
  /** The zhuyin symbol an earlier choice option stands for, or
   *  null when the option names no symbol card. */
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

/** Seek segment phases (US-069 S3). The seek segment runs its
 *  own line sequence — reaction, intro, wrong-tap feedback,
 *  found, guide — so the bubble follows the module's line while
 *  it is active. */
export type SeekPhase =
  | "reaction"
  | "intro"
  | "seeking"
  | "feedback"
  | "found"
  | "guide"
  | "done";

export function useSeekSegment(host: SeekSegmentHost) {
  const phase = ref<SeekPhase>("reaction");
  const line = ref<SeekPlaybackLine | null>(null);
  const wrongs = ref(0);
  const glow = ref(false);
  const found = ref(false);
  /** The swap-card line is playing; both end-state buttons stay
   *  disabled until the swap lands back on the pick segment. */
  const swapSpeaking = ref(false);

  function currentSeekSegment(): SeekSegment | null {
    const segment = host.current()?.segment;
    return segment?.type === "seek" ? segment : null;
  }

  /** The symbol the child picked earlier, resolved through the
   *  choice record the seek segment names. */
  const symbol = computed<ZhuyinSymbol | null>(() => {
    const segment = currentSeekSegment();
    if (!segment) return null;
    const optionId = host.records()[segment.fromRecord];
    if (!optionId) return null;
    return host.symbolForOption(optionId);
  });

  /** A picked card without seek data or without its artwork is
   *  a data error and fails loudly, naming the card — there is
   *  no fallback card or hotspot (owner rule). */
  const error = computed<string | null>(() => {
    const segment = currentSeekSegment();
    if (!segment) return null;
    const picked = symbol.value;
    if (!picked) {
      return `找不到先前選的符號（record "${segment.fromRecord}"）`;
    }
    if (!picked.seek) {
      return `符號 ${picked.glyph} 還沒有 S3 尋找資料（熱區與錄音）`;
    }
    if (!host.pictureRegistered(picked.seek.pictureKey)) {
      return `未登記的卡圖：${picked.seek.pictureKey}`;
    }
    if (!segment.feedbackStrategy) {
      return `seek 段落 ${segment.id} 未帶點錯回饋策略（feedbackStrategy）`;
    }
    if (!seekFeedbackStrategies[segment.feedbackStrategy]) {
      return `未知的點錯回饋策略：${segment.feedbackStrategy}`;
    }
    return null;
  });

  /** The picked card as neutral presentation for the view:
   *  picture, hotspot and reveal geometry, glow and found
   *  state. What the target *is* — the glyph on the reference
   *  card and the revealed mark — stays the usage's own and
   *  reaches the view through its slots, not through here. */
  const presentation = computed<SeekPresentation | null>(() => {
    const picked = symbol.value;
    if (!picked?.seek) return null;
    const seek = picked.seek;
    return {
      picture: host.pictureFor(seek.pictureKey),
      hotspot: { ...seek.hotspot },
      hotspotLabel: `符號藏在${seek.word}的這裡`,
      reveal: {
        x: seek.reveal.x,
        y: seek.reveal.y,
        scaleX: seek.revealScaleX ?? 1,
        scaleY: seek.revealScaleY ?? 1,
      },
      glow: glow.value,
      found: found.value,
    };
  });

  /** Whether the current segment offers the parent swap:
   *  it carries a swap line and the seek has run its course. */
  const canSwap = computed(() => {
    const segment = currentSeekSegment();
    return !!segment?.swapLine && phase.value === "done";
  });

  function fillTemplate(template: string): string {
    const picked = symbol.value;
    if (!picked?.seek) return template;
    return template
      .replaceAll("{glyph}", picked.glyph)
      .replaceAll("{word}", picked.seek.word);
  }

  function play(nextLine: SeekPlaybackLine, after?: () => void) {
    line.value = nextLine;
    host.playLine(nextLine, after);
  }

  function enter() {
    const segment = currentSeekSegment();
    if (!segment || error.value) return;
    const seek = symbol.value!.seek!;
    phase.value = "reaction";
    wrongs.value = 0;
    glow.value = false;
    found.value = false;
    play(
      {
        speakerId: segment.speaker,
        text: seek.reactionText,
        audioKey: seek.reactionAudio,
      },
      () => {
        phase.value = "intro";
        play(
          {
            speakerId: segment.speaker,
            text: fillTemplate(segment.introTemplate),
            audioKey: seek.introAudio,
          },
          () => {
            phase.value = "seeking";
          },
        );
      },
    );
  }

  function introLine(): SeekPlaybackLine {
    const segment = currentSeekSegment()!;
    return {
      speakerId: segment.speaker,
      text: fillTemplate(segment.introTemplate),
      audioKey: symbol.value!.seek!.introAudio,
    };
  }

  function tapWrong() {
    const segment = currentSeekSegment();
    if (!segment || phase.value !== "seeking") return;
    const strategy = seekFeedbackStrategies[segment.feedbackStrategy];
    // An unknown or missing strategy name is a load error (see
    // the error computed above) and the segment never enters;
    // this guard only keeps the handler total.
    if (!strategy) return;
    wrongs.value += 1;
    phase.value = "feedback";
    const decision = strategy(wrongs.value, segment);
    if (decision.glow) glow.value = true;
    play(
      {
        speakerId: segment.speaker,
        text: decision.text,
        audioKey: decision.audioKey,
      },
      () => {
        line.value = introLine();
        phase.value = "seeking";
      },
    );
  }

  function tapHotspot() {
    const segment = currentSeekSegment();
    if (!segment || phase.value !== "seeking") return;
    const seek = symbol.value!.seek!;
    found.value = true;
    phase.value = "found";
    play(
      {
        speakerId: segment.speaker,
        text: fillTemplate(segment.foundTemplate),
        audioKey: seek.foundAudio,
      },
      () => {
        phase.value = "guide";
        play(
          {
            speakerId: segment.guideSpeaker,
            text: fillTemplate(segment.guideTemplate),
            audioKey: seek.guideAudio,
          },
          () => {
            phase.value = "done";
          },
        );
      },
    );
  }

  function replaySymbol() {
    const seek = symbol.value?.seek;
    if (!seek || !found.value) return;
    host.playRecording(seek.symbolAudio);
  }

  /** Parent action in the seek done state (US-083, design
   *  2026-12-25): put the learned card back and pick a new one.
   *  The seek segment's swapLine plays first (Buzto narrates the
   *  swap), then the module sends its end notice naming the
   *  record to clear; the core clears it and returns the flow
   *  to the choice segment that recorded it — re-entering
   *  re-deals its batches, so the dropped card is neither
   *  excluded nor guaranteed, and the card keeps no progress:
   *  a re-pick starts its seek from the top. A seek segment
   *  without a swapLine has no button. */
  function swapCard() {
    const segment = currentSeekSegment();
    if (!segment) return;
    if (phase.value !== "done" || swapSpeaking.value) return;
    const swapLine = segment.swapLine;
    if (!swapLine) return;
    swapSpeaking.value = true;
    play(
      {
        speakerId: swapLine.speaker,
        text: swapLine.text,
        audioKey: swapLine.audio,
      },
      () => {
        swapSpeaking.value = false;
        host.endSegment({ clearRecordKey: segment.fromRecord });
      },
    );
  }

  /** Leave hook (the core calls this on every segment change
   *  away from a seek segment): drop what only belongs to the
   *  segment in progress — the line on the bubble and a
   *  swap still marked as speaking. Entering the seek segment
   *  replays the sequence from the top through enter(). */
  function leave() {
    line.value = null;
    swapSpeaking.value = false;
  }

  return {
    phase,
    line,
    wrongs,
    glow,
    found,
    swapSpeaking,
    symbol,
    presentation,
    canSwap,
    error,
    enter,
    leave,
    tapWrong,
    tapHotspot,
    replaySymbol,
    swapCard,
  };
}
