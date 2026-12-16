<script setup lang="ts">
import ZhuyinText from "@/components/molecules/track/ZhuyinText.vue";
import type { TrackStopProps } from "@/interfaces/track";

withDefaults(defineProps<TrackStopProps>(), {
  state: "upcoming",
  x: 0,
  y: 50,
});
</script>

<template>
  <div
    class="track-stop"
    :class="`track-stop--${state}`"
    :style="{ left: `${x}%`, top: `${y}%` }"
  >
    <span class="track-stop__marker" aria-hidden="true" />
    <span class="track-stop__content"
      ><slot><ZhuyinText v-if="label" :text="label" /></slot
    ></span>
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
  font-weight: 900;
  line-height: 1.15;
}
/* Each symbol is its own card, as in the prototype practice
   overlay: translucent fill, white border, white glyph. */
.track-stop__content {
  /* A symbol plus its tone mark (ㄚˇ, ㄤˊ) is two characters;
     never break between them at the track's right edge. */
  white-space: nowrap;
  padding: 4px 20px 10px;
  border: 5px solid var(--track-symbol-border);
  border-radius: 28px;
  background: var(--track-symbol-bg);
  color: var(--track-symbol-color);
  transition:
    background 0.25s,
    border-color 0.25s,
    transform 0.25s;
}
/* The stop the slide has reached lights up yellow, prototype-style. */
.track-stop--current .track-stop__content {
  border-color: #fff;
  background: var(--track-symbol-lit-bg);
  color: var(--track-symbol-lit-color);
  transform: scale(1.12) rotate(-2deg);
}
.track-stop__marker {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 3px solid var(--track-line-color);
  background: transparent;
}
.track-stop--current .track-stop__marker {
  border-color: var(--track-stop-color);
  background: var(--track-stop-color);
}
/* Passed stops stay full-bright; only the marker differs. */
.track-stop--passed .track-stop__marker {
  border-color: var(--track-stop-color);
  background: transparent;
}
</style>
