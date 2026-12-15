<script setup lang="ts">
import type { SnackPlateProps } from "@/interfaces/props";

/** Finished snack plate organism (T21): presents what the child
 *  chose, with the decoration heart inline until the atoms stage
 *  extracts HeartIcon. Presentation only, no events. */
withDefaults(defineProps<SnackPlateProps>(), {
  decorationColor: "#e75480",
  finished: false,
});
</script>

<template>
  <div class="snack-plate" :class="{ 'is-finished': finished }">
    <div class="snack-plate__contents">
      <span
        v-for="(item, index) in contents.slice(0, 8)"
        :key="`${item.id}-${index}`"
        class="snack-plate__item"
        :aria-label="item.name"
      >{{ item.picture }}</span>
      <svg class="snack-plate__heart" viewBox="0 0 100 90" aria-hidden="true">
        <path
          d="M50 84 C20 58 6 40 6 24 C6 10 16 2 28 2 C39 2 47 9 50 17 C53 9 61 2 72 2 C84 2 94 10 94 24 C94 40 80 58 50 84 Z"
          :fill="decorationColor"
        />
      </svg>
    </div>
    <svg class="snack-plate__plate" viewBox="0 0 220 60" aria-hidden="true">
      <ellipse cx="110" cy="30" rx="104" ry="24" fill="#f4f6f7" stroke="#d5dbdb" stroke-width="3" />
      <ellipse cx="110" cy="28" rx="72" ry="15" fill="#eaeded" />
    </svg>
  </div>
</template>

<style scoped>
.snack-plate {
  position: relative;
  width: min(340px, 84vw);
  margin: 0 auto;
}
.snack-plate__contents {
  position: absolute;
  inset: -34% 10% auto;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: flex-end;
  gap: 2px;
  z-index: 1;
}
.snack-plate__item {
  font-size: calc(var(--props-picture-size) * 0.66);
  line-height: 1;
}
.snack-plate__heart {
  width: calc(var(--props-picture-size) * 0.72);
}
.snack-plate__plate { width: 100%; display: block; }
.snack-plate.is-finished .snack-plate__heart {
  animation: heart-pulse 900ms ease-in-out infinite alternate;
  transform-origin: center;
}
@keyframes heart-pulse {
  from { transform: scale(1); }
  to { transform: scale(1.14); }
}
</style>
