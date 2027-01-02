import { dealZhuyinBatches } from "@/services/zhuyinBatches";
import { dialogueLine } from "@/services/dialogueLines";
import { zhuyinSymbolByGlyph } from "@/services/zhuyinData";
import type {
  ChoiceOptionSegmentData,
  ChoiceSegment,
  SeekSegment,
} from "@/interfaces/flow";
import type { PlaybackLine } from "@/interfaces/playback";
import type { ZhuyinSymbol } from "@/interfaces/zhuyin";

/** The named-strategy registry (US-082 item 1, US-080 T06):
 *  behaviour shapes that scripts choose between live here, keyed
 *  by the strategy name the script data carries. A segment names
 *  a strategy; the registry resolves the name to the
 *  implementation; segment modules never pick a shape
 *  themselves. The table is a static lookup — no dynamic
 *  registration (manual decision, same as segment dispatch).
 *  An unknown name is a data error and fails loudly at load;
 *  there is no default strategy. */

/** What one wrong tap should do in a seek segment: which of the
 *  segment's feedback lines to play, and whether the hotspot
 *  lights up as a hint. */
export interface SeekFeedbackDecision {
  text: string;
  audioKey?: string;
  glow: boolean;
}

/** A seek feedback strategy is a pure decision (brief approach
 *  A): given how many wrong taps have happened and the segment's
 *  own data (the feedback lines live in the segment), it decides
 *  the next feedback. It holds no state — the wrong count and
 *  the glow flag stay in the seek module, which also renders
 *  them. Strategy parameters (SeekSegment.feedbackStrategyParams)
 *  are part of the data shape from the start; the first batch of
 *  strategies takes none. */
export type SeekFeedbackStrategy = (
  wrongs: number,
  segment: SeekSegment,
) => SeekFeedbackDecision;

export const seekFeedbackStrategies: Record<string, SeekFeedbackStrategy> = {
  /** Practice ladder (the US-069 S3 behaviour): the first wrong
   *  tap gets the try-again line; from the second on, the hint
   *  line plays and the hotspot glows. */
  "practice-ladder": (wrongs, segment) =>
    wrongs <= 1
      ? {
          text: segment.wrongOnceText,
          audioKey: segment.wrongOnceAudio,
          glow: false,
        }
      : {
          text: segment.wrongTwiceText,
          audioKey: segment.wrongTwiceAudio,
          glow: true,
        },
  /** Quiz, no hints: every wrong tap gets the same feedback
   *  line and the hotspot never glows — a quiz does not point at
   *  the answer. */
  "quiz-no-hints": (_wrongs, segment) => ({
    text: segment.wrongOnceText,
    audioKey: segment.wrongOnceAudio,
    glow: false,
  }),
};

/** A choice batching strategy: how a choice segment's options
 *  are dealt into the batches the pick bar walks through.
 *  `batches` says whether dealing can produce more than one
 *  batch — load validation requires exhaustedLine only then,
 *  and the pick bar offers 換一批 only then. Dealing is a
 *  fresh random deal where the strategy says so; it happens
 *  on segment entry, in the choice module. */
export interface ChoiceBatchingStrategy {
  batches: boolean;
  deal: (
    options: ChoiceOptionSegmentData[],
  ) => ChoiceOptionSegmentData[][];
}

export const choiceBatchingStrategies: Record<
  string,
  ChoiceBatchingStrategy
> = {
  /** Every option in a single batch, in data order: the
   *  plain choice — pick one of these. No 換一批. */
  all: {
    batches: false,
    deal: (options) => [[...options]],
  },
  /** The US-069 pick-a-symbol deal (D06): a random three at
   *  a time, shape- and sound-similar symbols never in the
   *  same batch. The deal keys on the option's display text —
   *  the glyph itself (US-105) — not on its picture, and the
   *  symbols are derived from the catalog entries' teaching
   *  data at deal time (US-087). Options whose text is not a
   *  zhuyin glyph take no part in this deal. */
  "zhuyin-grouped": {
    batches: true,
    deal: (options) => {
      const optionByGlyph = new Map(
        options.map((o) => [o.text, o]),
      );
      const symbols = options
        .map((o) => zhuyinSymbolByGlyph(o.text))
        .filter((symbol) => symbol !== null);
      return dealZhuyinBatches(symbols).map((batch) =>
        batch
          .map((symbol) => optionByGlyph.get(symbol.glyph))
          .filter((option) => option !== undefined),
      );
    },
  },
};

/** A choice round strategy (US-069 S4 T06): the decisions one
 *  round of an in-segment-answering choice segment needs —
 *  which option in the dealt batch is this round's target,
 *  which recording poses the round's question, and the lines
 *  for a wrong and a correct pick. The strategy is a set of
 *  decisions, like the seek feedback strategy: it holds no
 *  playback state — the round's target, the dealt batches and
 *  the playing of lines and recordings stay in the choice
 *  module, which asks the strategy at each decision point.
 *  The module looks the strategy up once per decision by the
 *  name the segment data carries (ChoiceSegment.roundStrategy);
 *  an unknown name is a data error and fails loudly at load. */
export interface ChoiceRoundStrategy {
  /** Pick this round's target from the dealt batch. The rng
   *  is the caller's (the module's, injectable for tests);
   *  the same batch and rng sequence must give the same
   *  target. */
  pickTarget: (
    options: ChoiceOptionSegmentData[],
    rng: () => number,
  ) => ChoiceOptionSegmentData;
  /** The recording key that poses the round's question for
   *  this target (played through the host's recording path,
   *  on the segment speaker's catalog item). */
  promptRecordingKey: (
    segment: ChoiceSegment,
    target: ChoiceOptionSegmentData,
  ) => string;
  /** The line played on a wrong pick this round. */
  wrongLine: (
    segment: ChoiceSegment,
    target: ChoiceOptionSegmentData,
  ) => PlaybackLine;
  /** The line played on the correct pick this round. */
  correctLine: (
    segment: ChoiceSegment,
    target: ChoiceOptionSegmentData,
  ) => PlaybackLine;
}

function roundSymbol(
  strategy: string,
  target: ChoiceOptionSegmentData,
): ZhuyinSymbol {
  const symbol = zhuyinSymbolByGlyph(target.text);
  if (!symbol) {
    throw new Error(
      `round strategy "${strategy}": option "${target.id}" text "${target.text}" is not a zhuyin glyph`,
    );
  }
  return symbol;
}

export const choiceRoundStrategies: Record<string, ChoiceRoundStrategy> = {
  /** Listen and point (US-069 S4): each round poses one
   *  symbol's own sound and the child points at its card.
   *  The target is drawn from the dealt batch (the batching
   *  strategy has already kept similar symbols apart, Q03);
   *  the prompt recording is the symbol's established unit
   *  sound; a wrong pick plays the symbol's hint line, read
   *  through the dialogue line module from the key the
   *  symbol's teaching data carries; the correct pick's
   *  reaction is the fixed pattern line, derived at the point
   *  of use — its recording is produced with the S4 lines
   *  and attaches later, so the line carries no audio key
   *  yet and is spoken by the computer voice until then. */
  "zhuyin-listen": {
    pickTarget: (options, rng) => {
      if (!options.length) {
        throw new Error(
          'round strategy "zhuyin-listen": cannot pick a target from an empty batch',
        );
      }
      const index = Math.min(
        options.length - 1,
        Math.floor(rng() * options.length),
      );
      return options[index];
    },
    promptRecordingKey: (_segment, target) => {
      const symbol = roundSymbol("zhuyin-listen", target);
      const audio = symbol.seek?.symbolAudio;
      if (!audio) {
        throw new Error(
          `round strategy "zhuyin-listen": symbol ${symbol.glyph} has no unit sound (seek.symbolAudio)`,
        );
      }
      return audio;
    },
    wrongLine: (_segment, target) => {
      const symbol = roundSymbol("zhuyin-listen", target);
      if (!symbol.hint) {
        throw new Error(
          `round strategy "zhuyin-listen": symbol ${symbol.glyph} has no hint line (data.zhuyin.hint)`,
        );
      }
      const line = dialogueLine(symbol.hint);
      return {
        speakerId: line.speakerKey,
        text: line.text,
        audioUrl: line.audioUrl,
      };
    },
    correctLine: (segment, target) => {
      const symbol = roundSymbol("zhuyin-listen", target);
      return {
        speakerId: segment.speaker,
        text: `找到了！這就是${symbol.glyph}。`,
      };
    },
  },
};
