import { dealZhuyinBatches } from "@/services/zhuyinBatches";
import { zhuyinSymbolByGlyph } from "@/services/zhuyinData";
import type {
  ChoiceOptionSegmentData,
  SeekSegment,
} from "@/interfaces/flow";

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
