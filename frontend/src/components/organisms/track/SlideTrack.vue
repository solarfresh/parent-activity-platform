<script setup lang="ts">
import { computed, watch } from "vue";

import TrackGuide from "@/components/molecules/track/TrackGuide.vue";
import TrackPath from "@/components/molecules/track/TrackPath.vue";
import TrackStop from "@/components/molecules/track/TrackStop.vue";
import { useTrackProgress } from "@/composables/useTrackProgress";
import type { SlideTrackEmits, SlideTrackProps } from "@/interfaces/track";

/**
 * SlideTrack organism (T20): merge track for hand-slide blending.
 * Composes the T16 molecules with useTrackProgress. State is given
 * from outside — the flow sets stops, mode, and targetIndex, and
 * this only performs the slide and reports arrival. Changing
 * targetIndex slides from the current position, forward or back;
 * replaying a station is stepping back first, then forward again.
 */
const props = withDefaults(defineProps<SlideTrackProps>(), {
  mode: "demo",
  targetIndex: 0,
  shape: "straight",
  skin: "plain",
  duration: 2400,
});
const emit = defineEmits<SlideTrackEmits>();

const { progress, stopState, advanceTo } = useTrackProgress({
  stopCount: props.stops.length,
  duration: props.duration,
  onArrive: (index) => {
    emit("arrived", index);
    if (index === props.stops.length - 1) emit("complete");
  },
});

watch(
  () => props.targetIndex,
  (index) => advanceTo(index),
);

/** Stop positions match the guide/path coordinate space (2%..98%);
 *  the whole track is inset by margin below so the symbol cards at
 *  the end stops stay inside the backing card instead of spilling
 *  past its edges. */
const stopX = (index: number) =>
  props.stops.length > 1 ? 2 + (index / (props.stops.length - 1)) * 96 : 50;
const stopY = (index: number) => {
  if (props.shape !== "arc" || props.stops.length < 2) return 50;
  const p = index / (props.stops.length - 1);
  return ((20 - Math.sin(p * Math.PI) * 13) / 24) * 100;
};

const showGuide = computed(() => props.mode !== "challenge");
</script>

<template>
  <div class="slide-track" :class="`is-${mode}`">
    <TrackPath class="slide-track__path" :shape="shape" :skin="skin" />
    <TrackStop
      v-for="(label, index) in stops"
      :key="index"
      :state="stopState(index)"
      :x="stopX(index)"
      :y="stopY(index)"
    >
      {{ label }}
    </TrackStop>
    <TrackGuide v-if="showGuide" :progress="progress" :shape="shape">
      <span class="slide-track__hand" aria-hidden="true">✋</span>
    </TrackGuide>
  </div>
</template>

<style scoped>
.slide-track {
  position: relative;
  /* Inset so end-stop symbol cards (centred on 2%/98%) do not
     overflow the dark backing card; path, stops, and hand guide
     share the inset coordinate space. */
  width: calc(100% - 24%);
  margin-inline: 12%;
  height: var(--slide-track-height);
}
.slide-track__path {
  position: absolute;
  inset: 0;
  /* The line stays faint so it is never misread as the zhuyin "ㄧ"
     between two symbols; it only reads as a path while sliding.
     On the dark backing it needs a little more presence. */
  opacity: 0.7;
}
.slide-track__hand {
  display: block;
  font-size: var(--slide-track-guide-size);
  line-height: 1;
  transform: translateY(-55%) rotate(-12deg);
}
.is-practice :deep(.track-stop) {
  font-size: var(--track-zhuyin-font-size);
}
.is-challenge :deep(.track-stop) {
  font-size: var(--track-zhuyin-font-size);
}
</style>
