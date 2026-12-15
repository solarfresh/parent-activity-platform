import { onBeforeUnmount, ref } from "vue";

import type {
  SpeechSource,
  UseSpeechOptions,
  UseSpeechReturn,
} from "@/interfaces/flow";

/**
 * Voice playback for the player (T24). Computer voice first
 * (speechSynthesis, zh-TW voice preferred, adjustable rate, zhuyin
 * lengthened for demonstration); the SpeechSource interface
 * reserves a recorded-audio variant so swapping implementation
 * later does not change callers. A cancelled line resolves false
 * and never reports completion, so the flow cannot advance on a
 * line that was cut off.
 *
 * Actual pronunciation quality is not verified here; it needs a
 * real device trial with the child.
 */
export function useSpeech({
  rate = 0.85,
  lang = "zh-TW",
}: UseSpeechOptions = {}): UseSpeechReturn {
  const speaking = ref(false);
  let settle: ((finished: boolean) => void) | null = null;

  function pickVoice(): SpeechSynthesisVoice | null {
    if (typeof speechSynthesis === "undefined") return null;
    const voices = speechSynthesis.getVoices();
    return (
      voices.find((voice) => voice.lang === lang) ??
      voices.find((voice) => voice.lang.startsWith(lang.split("-")[0])) ??
      null
    );
  }

  function cancel() {
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    speaking.value = false;
    settle?.(false);
    settle = null;
  }

  function speak(
    source: SpeechSource,
    options: { rate?: number } = {},
  ): Promise<boolean> {
    if (source.kind === "recording") {
      // Reserved in the interface; recordings are not implemented yet.
      return Promise.reject(
        new Error("Recorded speech source is reserved, not implemented"),
      );
    }
    if (typeof speechSynthesis === "undefined") {
      return Promise.resolve(false);
    }
    cancel();
    const text = source.zhuyin ? `${source.text}，${source.zhuyin}` : source.text;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = options.rate ?? rate;
    const voice = pickVoice();
    if (voice) utterance.voice = voice;
    speaking.value = true;
    return new Promise<boolean>((resolve) => {
      settle = resolve;
      utterance.onend = () => {
        speaking.value = false;
        settle = null;
        resolve(true);
      };
      utterance.onerror = () => {
        speaking.value = false;
        settle = null;
        resolve(false);
      };
      speechSynthesis.speak(utterance);
    });
  }

  /** Lengthened, connected zhuyin for demonstration: symbols joined
   *  so the voice slides instead of segmenting, then the word. */
  function speakZhuyin(symbols: string[], word?: string): Promise<boolean> {
    const joined = symbols.join("——");
    const text = word ? `${joined}，${word}` : joined;
    return speak({ kind: "tts", text }, { rate: rate * 0.8 });
  }

  onBeforeUnmount(cancel);

  return { speaking, speak, speakZhuyin, cancel };
}
