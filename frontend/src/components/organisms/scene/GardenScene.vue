<script setup lang="ts">
import { computed } from "vue";

import type { GardenSceneProps, StageMode } from "@/interfaces/scene";

/** Garden background (issue #56): the ending scene's registered
 *  background, drawn in the prototype style — thick dark-brown
 *  outlines, saturated colours, grass, flowers, a picket fence and
 *  a tree instead of the kitchen decor. Background identity comes
 *  from the scene's backgroundId vocabulary; stageMode still
 *  selects the palette, so a garden under another mode tints
 *  rather than turning back into a kitchen. Presentation only. */
const props = withDefaults(defineProps<GardenSceneProps>(), {
  mode: "garden",
});

interface Palette {
  skyTop: string;
  skyBottom: string;
  hill: string;
  grass: string;
  grassEdge: string;
  fence: string;
  trunk: string;
  leaves: string;
  leavesDark: string;
}

const palettes: Record<StageMode, Palette> = {
  garden: {
    skyTop: "#aee7ff",
    skyBottom: "#e6f9d8",
    hill: "#a8dd8a",
    grass: "#79c25f",
    grassEdge: "#4d9b3a",
    fence: "#fff3d6",
    trunk: "#a9714b",
    leaves: "#2fbf71",
    leavesDark: "#1f8a4c",
  },
  warm: {
    skyTop: "#fff3d6",
    skyBottom: "#ffe1a8",
    hill: "#cde6a5",
    grass: "#8fce62",
    grassEdge: "#5da244",
    fence: "#fffdf7",
    trunk: "#a9714b",
    leaves: "#3cb371",
    leavesDark: "#227a4b",
  },
  cool: {
    skyTop: "#d8f1fb",
    skyBottom: "#eaf7fd",
    hill: "#b7e3c8",
    grass: "#6fc7a5",
    grassEdge: "#3f9c7d",
    fence: "#fffdf7",
    trunk: "#7a5a3d",
    leaves: "#2e9e7b",
    leavesDark: "#1b7a5c",
  },
  magic: {
    skyTop: "#3b2a63",
    skyBottom: "#5b3a8e",
    hill: "#5f8f6a",
    grass: "#4d7d57",
    grassEdge: "#38603f",
    fence: "#e8dcff",
    trunk: "#5b3a29",
    leaves: "#3f7d5c",
    leavesDark: "#2c5c42",
  },
};

const palette = computed(() => palettes[props.mode] ?? palettes.garden);
const fencePickets = Array.from({ length: 13 }, (_, i) => 24 + i * 62);
const flowers = [
  { x: 92, y: 448, petal: "#ef6f9c" },
  { x: 196, y: 472, petal: "#fffdf7" },
  { x: 318, y: 456, petal: "#ffd93b" },
  { x: 470, y: 474, petal: "#ef6f9c" },
  { x: 596, y: 452, petal: "#b388ff" },
  { x: 706, y: 470, petal: "#fffdf7" },
];
</script>

<template>
  <svg
    class="garden-scene"
    viewBox="0 0 800 500"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="garden-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" :stop-color="palette.skyTop" />
        <stop offset="100%" :stop-color="palette.skyBottom" />
      </linearGradient>
    </defs>
    <rect x="0" y="0" width="800" height="500" fill="url(#garden-sky)" />

    <!-- sun and clouds -->
    <g stroke="#3d2c29" stroke-width="5" stroke-linejoin="round">
      <circle cx="688" cy="92" r="40" fill="#ffd93b" />
      <path
        d="M96 118 a26 19 0 0 1 50-8 a21 16 0 0 1 18 24 h-76 a18 15 0 0 1 8-16Z"
        fill="#fffdf7"
      />
      <path
        d="M356 84 a22 16 0 0 1 42-7 a18 13 0 0 1 15 20 h-64 a15 13 0 0 1 7-13Z"
        fill="#fffdf7"
      />
    </g>

    <!-- distant hill, then the lawn the characters stand on -->
    <path
      d="M0 330 Q210 268 430 322 T800 306 V500 H0 Z"
      :fill="palette.hill"
      stroke="#3d2c29"
      stroke-width="5"
      stroke-linejoin="round"
    />
    <path
      d="M0 392 Q260 356 520 386 T800 380 V500 H0 Z"
      :fill="palette.grass"
      stroke="#3d2c29"
      stroke-width="5"
      stroke-linejoin="round"
    />
    <path
      d="M0 392 Q260 356 520 386 T800 380"
      fill="none"
      :stroke="palette.grassEdge"
      stroke-width="10"
    />

    <!-- picket fence along the back of the lawn -->
    <g stroke="#3d2c29" stroke-width="4" stroke-linejoin="round">
      <rect x="0" y="330" width="800" height="14" :fill="palette.fence" />
      <rect x="0" y="362" width="800" height="14" :fill="palette.fence" />
      <path
        v-for="x in fencePickets"
        :key="x"
        :d="`M${x} 306 l14 -18 l14 18 v88 h-28 Z`"
        :fill="palette.fence"
      />
    </g>

    <!-- tree -->
    <g stroke="#3d2c29" stroke-width="5" stroke-linejoin="round">
      <path
        d="M118 404 q6 -74 -8 -128 l34 0 q-10 58 2 128 Z"
        :fill="palette.trunk"
      />
      <circle cx="72" cy="216" r="58" :fill="palette.leavesDark" />
      <circle cx="168" cy="206" r="64" :fill="palette.leavesDark" />
      <circle cx="120" cy="150" r="66" :fill="palette.leaves" />
      <circle cx="96" cy="138" r="10" fill="#e83e6b" />
      <circle cx="152" cy="168" r="10" fill="#e83e6b" />
      <circle cx="126" cy="104" r="10" fill="#ffd93b" />
    </g>

    <!-- bush on the right -->
    <g stroke="#3d2c29" stroke-width="5" stroke-linejoin="round">
      <circle cx="668" cy="392" r="42" :fill="palette.leavesDark" />
      <circle cx="726" cy="380" r="50" :fill="palette.leaves" />
      <circle cx="706" cy="362" r="9" fill="#ef6f9c" />
      <circle cx="748" cy="392" r="9" fill="#ffd93b" />
    </g>

    <!-- flowers in the grass -->
    <g stroke="#3d2c29" stroke-width="3" stroke-linejoin="round">
      <g v-for="flower in flowers" :key="flower.x">
        <path
          :d="`M${flower.x} ${flower.y + 8} v20`"
          stroke="#1f8a4c"
          stroke-width="5"
        />
        <circle :cx="flower.x" :cy="flower.y" r="11" :fill="flower.petal" />
        <circle :cx="flower.x" :cy="flower.y" r="4.5" fill="#ffd93b" stroke="none" />
      </g>
    </g>
  </svg>
</template>

<style scoped>
.garden-scene {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  transition: opacity 0.35s ease;
}
</style>
