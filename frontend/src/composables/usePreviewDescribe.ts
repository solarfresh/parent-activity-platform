import { ref, type Ref } from "vue";

import { useSpeech } from "@/composables/useSpeech";

/**
 * Shared preview-and-describe behaviour for picture choices
 * (T05): the town map places and the situation picker pictures
 * both describe themselves by voice on hover or focus (D06),
 * and touch devices have no hover, so the first touch previews
 * the description and a tap on the already-previewed item
 * selects it. The two components previously duplicated this
 * logic; only the description text and the selection action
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
  /** Called when an item is selected (click, or second touch). */
  onSelect: (item: T) => void;
  /** Defaults to the shared computer voice (useSpeech). */
  speakText?: (text: string) => void;
}

export interface UsePreviewDescribeReturn<T extends PreviewDescribable> {
  /** Id of the item last described, for the previewed highlight. */
  previewedId: Ref<string | null>;
  /** Mark the item previewed and speak its description. */
  describe: (item: T) => void;
  /** Hover describes; touch goes through onClick preview instead. */
  onPointerEnter: (event: PointerEvent, item: T) => void;
  /** First touch previews; anything else selects. */
  onClick: (event: MouseEvent, item: T) => void;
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
    // Mouse/pen hover describes; touch goes through onClick
    // preview so a tap is never both description and selection
    // at once.
    if (event.pointerType === "touch") return;
    describe(item);
  }

  function onClick(event: MouseEvent, item: T) {
    const isTouch = (event as PointerEvent).pointerType === "touch";
    if (isTouch && previewedId.value !== item.id) {
      describe(item);
      return;
    }
    onSelect(item);
  }

  return { previewedId, describe, onPointerEnter, onClick };
}
