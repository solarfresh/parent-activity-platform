<script setup lang="ts">
import { computed } from "vue";

import type { TrackPathProps } from "../../../interfaces/track";

const props = withDefaults(defineProps<TrackPathProps>(), {
  shape: "straight",
  skin: "plain",
});

const pathD = computed(() =>
  props.shape === "arc" ? "M 2 20 Q 50 -6 98 20" : "M 2 12 L 98 12",
);
</script>

<template>
  <svg class="track-path" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
    <path :d="pathD" class="track-path__line" />
    <path v-if="skin === 'railway'" :d="pathD" class="track-path__ties" />
  </svg>
</template>

<style scoped>
.track-path { width: 100%; height: 100%; display: block; overflow: visible; }
.track-path__line {
  fill: none;
  stroke: var(--track-line-color);
  stroke-width: 1.2;
  stroke-linecap: round;
  vector-effect: non-scaling-stroke;
}
.track-path__ties {
  fill: none;
  stroke: var(--track-line-color);
  stroke-width: 5;
  stroke-dasharray: 0.6 3.4;
  vector-effect: non-scaling-stroke;
}
</style>
