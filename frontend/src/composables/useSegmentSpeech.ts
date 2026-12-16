import { ref, type Ref } from "vue";

import type {
  PracticePhase,
  ScriptSegment,
  UseSpeechReturn,
  WordEntry,
} from "@/interfaces/flow";

/**
 * Segment voice orchestration for the assembly page (T25 split,
 * 2026-12-15). Owns what gets spoken per segment type and when the
 * flow may advance: line/reaction/ending advance only via
 * onSpeechDone after the voice actually finishes; choice/material
 * speak their prompt and wait for the child; practice demonstrates
 * with the track sliding alongside the lengthened zhuyin (replay
 * steps back first, matching the hand-slide motion), challenge
 * skips the demonstration. A cancelled or failed line never
 * advances — speechFailed rises instead so the page can show a
 * parent continue button and playback cannot stall on a silent
 * device. Replay re-speaks without advancing.
 *
 * The flow context is passed per call rather than captured at
 * creation, because the flow's own segment callbacks are what
 * trigger speaking; this keeps the two composables decoupled.
 */
export interface SegmentSpeechContext {
  /** Fill choice-record placeholders in a line before speaking. */
  fillText: (text: string) => string;
  /** Practice word resolved by the flow from the record (R2b). */
  practiceWord?: WordEntry;
  practicePhase: PracticePhase;
  isReplay?: boolean;
  onSpeechDone: () => void;
}

export interface UseSegmentSpeechReturn {
  /** True when a line that should advance failed to speak. */
  speechFailed: Ref<boolean>;
  /** SlideTrack target index driven by the practice demonstration. */
  trackTarget: Ref<number>;
  speakSegment: (
    segment: ScriptSegment,
    context: SegmentSpeechContext,
  ) => Promise<void>;
  /** Parent-confirmation praise; advances on completion. */
  speakPraise: (onSpeechDone: () => void) => Promise<void>;
  /** Invalidate and cancel any in-flight line (select, restart). */
  cancelPending: () => void;
  /** Clear per-segment voice state when a new segment starts. */
  resetForSegment: () => void;
}

export function useSegmentSpeech(
  speech: UseSpeechReturn,
): UseSegmentSpeechReturn {
  const speechFailed = ref(false);
  const trackTarget = ref(0);
  let speechSeq = 0;

  async function speakSegment(
    seg: ScriptSegment,
    {
      fillText,
      practiceWord,
      practicePhase,
      isReplay = false,
      onSpeechDone,
    }: SegmentSpeechContext,
  ) {
    const seq = ++speechSeq;
    const current = () => seq === speechSeq;
    switch (seg.type) {
      case "line":
      case "reaction":
      case "ending": {
        const ok = await speech.speak({
          kind: "tts",
          text: fillText(seg.text),
          zhuyin: seg.type === "line" ? seg.zhuyin : undefined,
        });
        if (!current()) return;
        if (ok) onSpeechDone();
        else speechFailed.value = true;
        break;
      }
      case "choice":
      case "material":
        await speech.speak({ kind: "tts", text: fillText(seg.prompt) });
        break;
      case "practice": {
        if (seg.mode === "challenge" && !isReplay) {
          await speech.speak({ kind: "tts", text: fillText(seg.prompt) });
          break;
        }
        await speech.speak({ kind: "tts", text: fillText(seg.prompt) });
        if (!current()) return;
        // Slide with the lengthened zhuyin demonstration. Replay
        // steps back first, matching the hand-slide motion.
        trackTarget.value = 0;
        await new Promise((resolve) => setTimeout(resolve, 350));
        if (!current()) return;
        const entry = practiceWord;
        trackTarget.value = (entry?.symbols.length ?? 1) - 1;
        const ok = await speech.speakZhuyin(
          entry?.symbols ?? [],
          entry?.word,
        );
        if (!current()) return;
        if (ok && practicePhase === "demo") onSpeechDone();
        else if (!ok && practicePhase === "demo") {
          speechFailed.value = true;
        }
        break;
      }
    }
  }

  async function speakPraise(onSpeechDone: () => void) {
    const seq = ++speechSeq;
    const ok = await speech.speak({ kind: "tts", text: "好棒，滑得很好！" });
    if (seq !== speechSeq) return;
    if (ok) onSpeechDone();
    else speechFailed.value = true;
  }

  function cancelPending() {
    speechSeq += 1;
    speech.cancel();
  }

  function resetForSegment() {
    trackTarget.value = 0;
    speechFailed.value = false;
  }

  return {
    speechFailed,
    trackTarget,
    speakSegment,
    speakPraise,
    cancelPending,
    resetForSegment,
  };
}
