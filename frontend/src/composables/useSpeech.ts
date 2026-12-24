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
  const muted = ref(false);
  let settle: ((finished: boolean) => void) | null = null;
  let muteTimer: ReturnType<typeof setTimeout> | undefined;
  /** The recording element currently sounding. cancel() must
   *  pause it: settling the promise alone left the sound playing
   *  into the next segment (an S1 line cut off at the continue
   *  tap was heard again inside S2, local verification
   *  2026-12-24). */
  let currentAudio: HTMLAudioElement | null = null;

  function stopCurrentAudio() {
    if (currentAudio) {
      currentAudio.pause();
      currentAudio = null;
    }
  }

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
    stopCurrentAudio();
    clearTimeout(muteTimer);
    speaking.value = false;
    settle?.(false);
    settle = null;
  }

  /** Parent sound toggle (R5). Muting mid-line finishes the line
   *  as heard so the flow advances instead of stalling; muted
   *  lines then pace themselves with a timed pause. */
  function toggleMuted() {
    muted.value = !muted.value;
    if (muted.value && speaking.value) {
      if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
      stopCurrentAudio();
      clearTimeout(muteTimer);
      speaking.value = false;
      settle?.(true);
      settle = null;
    }
  }

  /** Silent pacing for a muted line: roughly the time the voice
   *  would have taken, so scenes do not flash past. */
  function speakMuted(text: string): Promise<boolean> {
    cancel();
    speaking.value = true;
    const ms = Math.min(4200, Math.max(900, text.length * 190));
    return new Promise<boolean>((resolve) => {
      settle = resolve;
      muteTimer = setTimeout(() => {
        speaking.value = false;
        settle = null;
        resolve(true);
      }, ms);
    });
  }

  function speak(
    source: SpeechSource,
    options: { rate?: number } = {},
  ): Promise<boolean> {
    if (source.kind === "recording") {
      if (muted.value) return speakMuted("");
      cancel();
      const audio = new Audio(source.url);
      currentAudio = audio;
      speaking.value = true;
      return new Promise<boolean>((resolve) => {
        settle = resolve;
        const release = () => {
          if (currentAudio === audio) currentAudio = null;
        };
        audio.onended = () => {
          release();
          speaking.value = false;
          settle = null;
          resolve(true);
        };
        audio.onerror = () => {
          release();
          speaking.value = false;
          settle = null;
          resolve(false);
        };
        void audio.play().catch(() => {
          release();
          speaking.value = false;
          settle = null;
          resolve(false);
        });
      });
    }
    const text = source.zhuyin ? `${source.text}，${source.zhuyin}` : source.text;
    if (muted.value) return speakMuted(text);
    if (typeof speechSynthesis === "undefined") {
      return Promise.resolve(false);
    }
    cancel();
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

  return { speaking, muted, toggleMuted, speak, speakZhuyin, cancel };
}
