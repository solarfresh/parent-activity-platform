<script setup lang="ts">
import { computed } from "vue";

import type { KitchenSceneProps } from "@/interfaces/scene";

/** Kitchen background organism (T22): static SVG layers — wall,
 *  window, cabinets, counter — with a lighting tone from outside.
 *  Presentation only, no events; dimming is the stage overlay's job,
 *  not the scene's. Colors stay muted so characters and props in
 *  front of it carry the attention. */
const props = withDefaults(defineProps<KitchenSceneProps>(), {
  lighting: "day",
});

const palettes = {
  day: {
    wall: "#f3ead9",
    wallLow: "#e9dcc3",
    window: "#cfe4ee",
    windowFrame: "#b9a888",
    cabinet: "#cdb894",
    cabinetLine: "#b39d72",
    counter: "#d9c8a6",
    counterEdge: "#bfa87e",
    floor: "#e2d3b4",
  },
  warm: {
    wall: "#f6e3c8",
    wallLow: "#ecd2ab",
    window: "#f2d8a8",
    windowFrame: "#b3925e",
    cabinet: "#d3ae7c",
    cabinetLine: "#b28c54",
    counter: "#e0c08c",
    counterEdge: "#c19a5e",
    floor: "#e8cc9e",
  },
  evening: {
    wall: "#d8d2c4",
    wallLow: "#c6bda9",
    window: "#9fb4c4",
    windowFrame: "#8d8271",
    cabinet: "#b3a284",
    cabinetLine: "#94835f",
    counter: "#c2b08c",
    counterEdge: "#a38d63",
    floor: "#cbbc9c",
  },
} as const;

const palette = computed(() => palettes[props.lighting]);
</script>

<template>
  <svg
    class="kitchen-scene"
    viewBox="0 0 800 500"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    <!-- wall and floor -->
    <rect x="0" y="0" width="800" height="380" :fill="palette.wall" />
    <rect x="0" y="380" width="800" height="120" :fill="palette.floor" />
    <rect x="0" y="300" width="800" height="80" :fill="palette.wallLow" />
    <!-- window -->
    <g>
      <rect x="70" y="60" width="190" height="170" rx="8" :fill="palette.window" />
      <rect
        x="70" y="60" width="190" height="170" rx="8" fill="none"
        :stroke="palette.windowFrame" stroke-width="10"
      />
      <line x1="165" y1="60" x2="165" y2="230" :stroke="palette.windowFrame" stroke-width="8" />
      <line x1="70" y1="145" x2="260" y2="145" :stroke="palette.windowFrame" stroke-width="8" />
      <circle cx="118" cy="102" r="20" fill="#f7e3a1" opacity="0.85" />
    </g>
    <!-- wall cabinets -->
    <g :fill="palette.cabinet" :stroke="palette.cabinetLine" stroke-width="4">
      <rect x="430" y="55" width="150" height="120" rx="6" />
      <rect x="595" y="55" width="150" height="120" rx="6" />
    </g>
    <line x1="505" y1="55" x2="505" y2="175" :stroke="palette.cabinetLine" stroke-width="4" />
    <line x1="670" y1="55" x2="670" y2="175" :stroke="palette.cabinetLine" stroke-width="4" />
    <!-- counter -->
    <rect x="0" y="330" width="800" height="26" :fill="palette.counter" />
    <rect x="0" y="356" width="800" height="10" :fill="palette.counterEdge" />
    <g :fill="palette.cabinet" :stroke="palette.cabinetLine" stroke-width="4">
      <rect x="40" y="366" width="210" height="110" rx="6" />
      <rect x="550" y="366" width="210" height="110" rx="6" />
    </g>
  </svg>
</template>

<style scoped>
.kitchen-scene {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}
</style>
