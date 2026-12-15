<script setup lang="ts">
import { computed, watch } from "vue";

const props = withDefaults(
  defineProps<{
    progress?: number;
    shape?: "straight" | "arc";
  }>(),
  { progress: 0, shape: "straight" },
);
const emit = defineEmits<{ arrived: [] }>();

const position = computed(() => {
  const x = 2 + props.progress * 96;
  const y = props.shape === "arc"
    ? 20 - Math.sin(props.progress * Math.PI) * 13
    : 12;
  return { left: `${x}%`, top: `${(y / 24) * 100}%` };
});

watch(
  () => props.progress,
  (value, previous) => {
    if (value >= 1 && previous < 1) emit("arrived");
  },
);
</script>

<template>
  <div class="track-guide" :style="position">
    <slot />
  </div>
</template>

<style scoped>
.track-guide {
  position: absolute;
  transform: translate(-50%, -50%);
  /* Position follows progress from useTrackProgress; no CSS transition,
     otherwise the guide lags behind the animated progress. */
  pointer-events: none;
}
</style>
