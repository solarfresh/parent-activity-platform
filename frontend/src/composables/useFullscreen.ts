import { getCurrentInstance, onBeforeUnmount, ref, type Ref } from "vue";

/**
 * Fullscreen toggle for the player container (F5, issue #89).
 * Option B from the brief: only the player container goes
 * fullscreen, not the whole page, so the cartoon fills the
 * screen without page chrome. State is synced from
 * `fullscreenchange`, so leaving with Esc or a system gesture
 * updates the parent-bar button instead of leaving it stale.
 *
 * Where the Fullscreen API is unavailable (some mobile
 * browsers), `supported` is false and the parent bar disables
 * the button explicitly; toggling then does nothing rather
 * than pretending. The document is injectable so the logic
 * runs in Node tests without a browser.
 */
export interface FullscreenDocument {
  fullscreenElement: Element | null;
  exitFullscreen?: () => Promise<void>;
  addEventListener: (type: string, listener: () => void) => void;
  removeEventListener: (type: string, listener: () => void) => void;
}

export interface UseFullscreenReturn {
  /** False when the browser has no usable Fullscreen API. */
  supported: Ref<boolean>;
  /** True while the target element is the fullscreen element. */
  isFullscreen: Ref<boolean>;
  toggle: () => Promise<void>;
}

export function useFullscreen(
  target: () => HTMLElement | null,
  doc: FullscreenDocument | undefined = typeof document === "undefined"
    ? undefined
    : document,
): UseFullscreenReturn {
  const supported = ref(
    doc !== undefined && typeof doc.exitFullscreen === "function",
  );
  const isFullscreen = ref(false);

  function sync() {
    isFullscreen.value =
      doc !== undefined &&
      doc.fullscreenElement !== null &&
      doc.fullscreenElement === target();
  }

  async function toggle() {
    if (!supported.value || doc === undefined) return;
    if (isFullscreen.value) {
      await doc.exitFullscreen?.();
      return;
    }
    const element = target();
    if (!element || typeof element.requestFullscreen !== "function") {
      // The container cannot go fullscreen here; say so through
      // `supported` instead of failing silently on every press.
      supported.value = false;
      return;
    }
    await element.requestFullscreen();
  }

  doc?.addEventListener("fullscreenchange", sync);
  sync();
  if (getCurrentInstance()) {
    onBeforeUnmount(() => doc?.removeEventListener("fullscreenchange", sync));
  }

  return { supported, isFullscreen, toggle };
}
