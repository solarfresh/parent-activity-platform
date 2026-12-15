<script setup lang="ts">
import type { TrackStopState } from "../../../composables/useTrackProgress";

withDefaults(
  defineProps<{
    state?: TrackStopState;
    x?: number;
    y?: number;
  }>(),
  { state: "upcoming", x: 0, y: 50 },
);
</script>

<template>
  <div
    class="track-stop"
    :class="`track-stop--${state}`"
    :style="{ left: `${x}%`, top: `${y}%` }"
  >
    <span class="track-stop__marker" aria-hidden="true" />
    <span class="track-stop__content"><slot /></span>
  </div>
</template>

<style scoped>
.track-stop {
  position: absolute;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  font-size: var(--track-zhuyin-font-size);
  line-height: 1;
}
.track-stop__marker {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 3px solid var(--track-line-color);
  background: #fff;
}
.track-stop--current .track-stop__marker {
  border-color: var(--track-stop-color);
  background: var(--track-stop-color);
}
.track-stop--passed { opacity: 0.55; }
.track-stop--passed .track-stop__marker {
  border-color: var(--track-stop-color);
  background: #fff;
}
</style>
