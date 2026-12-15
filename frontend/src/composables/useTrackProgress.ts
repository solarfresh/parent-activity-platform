import { computed, onBeforeUnmount, ref } from "vue";

/**
 * Shared track progress logic, outside the Atomic layers.
 * The script flow decides when to move; this only animates progress
 * between stops and reports arrival through onArrive.
 */
export type TrackStopState = "passed" | "current" | "upcoming";

export interface UseTrackProgressOptions {
  stopCount: number;
  duration?: number;
  onArrive?: (index: number) => void;
}

export function useTrackProgress({ stopCount, duration = 2400, onArrive }: UseTrackProgressOptions) {
  const progress = ref(0);
  const currentIndex = ref(0);
  const moving = ref(false);
  let frame: number | null = null;

  const stopProgress = (index: number) =>
    stopCount > 1 ? index / (stopCount - 1) : 0;

  function cancel() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    moving.value = false;
  }

  function advanceTo(index: number) {
    const target = Math.min(Math.max(index, 0), stopCount - 1);
    const from = progress.value;
    const to = stopProgress(target);
    cancel();
    if (from === to) {
      currentIndex.value = target;
      onArrive?.(target);
      return;
    }
    moving.value = true;
    const start = performance.now();
    const step = (now: number) => {
      const ratio = Math.min((now - start) / duration, 1);
      const eased = ratio < 0.5
        ? 2 * ratio * ratio
        : 1 - Math.pow(-2 * ratio + 2, 2) / 2;
      progress.value = from + (to - from) * eased;
      if (ratio < 1) {
        frame = requestAnimationFrame(step);
      } else {
        frame = null;
        moving.value = false;
        currentIndex.value = target;
        onArrive?.(target);
      }
    };
    frame = requestAnimationFrame(step);
  }

  function reset() {
    cancel();
    progress.value = 0;
    currentIndex.value = 0;
  }

  const stopState = computed(() => (index: number): TrackStopState =>
    index < currentIndex.value
      ? "passed"
      : index === currentIndex.value
        ? "current"
        : "upcoming",
  );

  onBeforeUnmount(cancel);

  return { progress, currentIndex, moving, advanceTo, reset, cancel, stopState, stopProgress };
}
