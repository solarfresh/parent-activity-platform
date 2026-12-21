import { ref, type Ref } from "vue";

import { useSpeech } from "@/composables/useSpeech";

/**
 * Shared preview-and-describe behaviour for picture choices:
 * the town map places and the situation picker pictures both
 * describe themselves by voice on hover or focus. Touch has no
 * hover: a tap selects directly, a long press previews without
 * selecting. Only the description text and the selection action
 * differ, so both are supplied by the caller.
 *
 * The speak function is injectable so the logic runs in Node
 * tests without a browser, mirroring useFullscreen's document.
 */
export interface PreviewDescribable {
  id: string;
}

export interface UsePreviewDescribeOptions<T extends PreviewDescribable> {
  /** Spoken description for one item. */
  describeText: (item: T) => string;
  /** Called when an item is selected (click or tap). */
  onSelect: (item: T) => void;
  /** Defaults to the shared computer voice (useSpeech). */
  speakText?: (text: string) => void;
}

export interface UsePreviewDescribeReturn<T extends PreviewDescribable> {
  /** Id of the item last described, for the previewed highlight. */
  previewedId: Ref<string | null>;
  /** Mark the item previewed and speak its description. */
  describe: (item: T) => void;
  /** Hover describes; touch goes through long-press instead. */
  onPointerEnter: (event: PointerEvent, item: T) => void;
  /** Tap or click selects, unless a long press just previewed. */
  onClick: (event: MouseEvent, item: T) => void;
  /** Touch down starts the long-press preview timer. */
  onPointerDown: (event: PointerEvent, item: T) => void;
  /** Release, leave, or cancel ends the long-press timer. */
  onPointerUp: () => void;
  onPointerLeave: () => void;
  onPointerCancel: () => void;
  /** Speak through the same voice, cancelling any current line. */
  speak: (text: string) => void;
}

export function usePreviewDescribe<T extends PreviewDescribable>({
  describeText,
  onSelect,
  speakText,
}: UsePreviewDescribeOptions<T>): UsePreviewDescribeReturn<T> {
  const previewedId = ref<string | null>(null);
  // Only create the speech voice when the caller did not inject
  // one, so tests never touch speechSynthesis. One voice per
  // component, as before: describing a new item cancels the
  // previous line instead of queueing behind it.
  const speech = speakText ? null : useSpeech();
  const speak =
    speakText ??
    ((text: string) => {
      void speech?.speak({ kind: "tts", text });
    });

  function describe(item: T) {
    previewedId.value = item.id;
    speak(describeText(item));
  }

  function onPointerEnter(event: PointerEvent, item: T) {
    // Mouse/pen hover describes; touch previews by long press.
    if (event.pointerType === "touch") return;
    describe(item);
  }

  let longPressTimer: ReturnType<typeof setTimeout> | undefined;
  let longPressFired = false;

  function clearLongPress() {
    clearTimeout(longPressTimer);
    longPressTimer = undefined;
  }

  function onPointerDown(event: PointerEvent, item: T) {
    if (event.pointerType !== "touch") return;
    longPressFired = false;
    clearLongPress();
    longPressTimer = setTimeout(() => {
      longPressFired = true;
      describe(item);
    }, 500);
  }

  function onClick(_event: MouseEvent, item: T) {
    clearLongPress();
    // The click after a long-press preview must not select.
    if (longPressFired) {
      longPressFired = false;
      return;
    }
    onSelect(item);
  }

  return {
    previewedId,
    describe,
    onPointerEnter,
    onClick,
    onPointerDown,
    onPointerUp: clearLongPress,
    onPointerLeave: () => { clearLongPress(); previewedId.value = null; },
    onPointerCancel: clearLongPress,
    speak,
  };
}
