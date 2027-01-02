import { computed, ref } from "vue";

import { seekFeedbackStrategies } from "@/composables/cartoon/strategyRegistry";
import { dialogueLine } from "@/services/dialogueLines";
import { revealScale } from "@/services/revealScale";
import type { SeekPresentation, SeekSegment } from "@/interfaces/flow";
import type { SegmentValidator } from "@/interfaces/playerModules";
import type { ZhuyinSymbol } from "@/interfaces/zhuyin";
import type {
  PlaybackLine,
  SeekPhase,
  SeekSegmentHost,
} from "@/interfaces/playback";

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

/** The revealed glyph's 1em box as a fraction of the seek card,
 *  per axis — the layout constants the reveal-scale derivation
 *  (services/revealScale) divides by, derived from the constants
 *  above the same way the production measurement script derived
 *  them: the stage is 16:9 and the card keeps the artwork's 4:5
 *  aspect, so the em box is the font ratio over the card's stage
 *  height on the tall axis and that times 5/4 on the wide axis. */
const EM_IN_CARD = {
  height:
    SEEK_CONSTANTS.revealedGlyphFontRatio /
    ((SEEK_CONSTANTS.cardHeightPct / 100) * (9 / 16)),
  width:
    (SEEK_CONSTANTS.revealedGlyphFontRatio /
      ((SEEK_CONSTANTS.cardHeightPct / 100) * (9 / 16))) *
    (5 / 4),
} as const;

/** A seek line read through the dialogue line module (US-112
 *  T03): the card names the line's dialogue item, and the item
 *  carries the speaker, the text and the recording — the seek
 *  module never reads the item's data itself. */
function seekLine(key: string): PlaybackLine {
  const line = dialogueLine(key);
  return {
    speakerId: line.speakerKey,
    text: line.text,
    audioUrl: line.audioUrl,
  };
}

/** The seek module's load validator (US-114 T02): a seek
 *  segment resolves its target from a record; the choice
 *  that wrote the record must be all-item, because
 *  backtracking collects its options' items as the seek's
 *  possible set (US-105, the frontend half of the backend
 *  write-path rule). Registered with the validation
 *  module's dispatch table as this module's
 *  SegmentValidator (it moves into the host registration
 *  in US-117, body unchanged). The lookups go unused —
 *  this check reads segment data only. */
export const seekSegmentValidator: SegmentValidator = (located) => {
  for (const { segment } of located.values()) {
    if (segment.type !== "seek" || !segment.fromRecord) continue;
    for (const { segment: candidate } of located.values()) {
      if (
        candidate.type === "choice" &&
        candidate.recordAs === segment.fromRecord &&
        candidate.options.some((o) => o.kind !== "item")
      ) {
        return `seek 段落 ${segment.id} 的來源選項須全為 item：${candidate.id}`;
      }
    }
  }
  return null;
};

export function useSeekSegment(host: SeekSegmentHost) {
  const phase = ref<SeekPhase>("reaction");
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

  /** The picked card's reveal scale, derived at the point of
   *  use from its hotspot and the glyph's ink box (US-109 T03);
   *  a derivation failure is a data error like any other here —
   *  it surfaces through `error` below and the presentation
   *  withholds itself, never a unit-scale fallback. */
  let scaleError: string | null = null;
  const scale = computed<{ scaleX: number; scaleY: number } | null>(() => {
    const picked = symbol.value;
    if (!picked?.seek) return null;
    try {
      scaleError = null;
      return revealScale(picked.glyph, picked.seek, EM_IN_CARD);
    } catch (caught) {
      scaleError =
        caught instanceof Error ? caught.message : String(caught);
      return null;
    }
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
    if (!host.pictureRegistered(picked.cardKey)) {
      return `未登記的卡圖：${picked.cardKey}`;
    }
    if (!segment.feedbackStrategy) {
      return `seek 段落 ${segment.id} 未帶點錯回饋策略（feedbackStrategy）`;
    }
    if (!seekFeedbackStrategies[segment.feedbackStrategy]) {
      return `未知的點錯回饋策略：${segment.feedbackStrategy}`;
    }
    if (!scale.value) {
      return `符號 ${picked.glyph} 的浮出倍率無法衍生：${scaleError ?? "未知錯誤"}`;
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
    if (!picked?.seek || !scale.value) return null;
    const seek = picked.seek;
    return {
      picture: host.pictureFor(picked.cardKey),
      hotspot: { ...seek.hotspot },
      hotspotLabel: `符號藏在${seek.anchorWord}的這裡`,
      reveal: {
        x: seek.reveal.x,
        y: seek.reveal.y,
        scaleX: scale.value.scaleX,
        scaleY: scale.value.scaleY,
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

  function play(nextLine: PlaybackLine, after?: () => void) {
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
    play(seekLine(seek.reaction), () => {
      phase.value = "intro";
      play(seekLine(seek.intro), () => {
        phase.value = "seeking";
      });
    });
  }

  function introLine(): PlaybackLine {
    return seekLine(symbol.value!.seek!.intro);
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
        host.showLine(introLine());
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
    play(seekLine(seek.found), () => {
      phase.value = "guide";
      play(seekLine(seek.guide), () => {
        phase.value = "done";
      });
    });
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
   *  segment in progress — a swap still marked as speaking.
   *  The line on the bubble is the core's to clear (it holds
   *  module lines since US-080 T07d). Entering the seek
   *  segment replays the sequence from the top through
   *  enter(). */
  function leave() {
    swapSpeaking.value = false;
  }

  return {
    phase,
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
