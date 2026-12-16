<script setup lang="ts">
import { computed } from "vue";

import type { KitchenSceneProps, StageMode } from "@/interfaces/scene";

/** Saturated storybook stage (R4a): the scene's stage-mode
 *  vocabulary id selects the palette — warm kitchen, cool blue,
 *  magic purple, garden green — while bunting, window, shelf jars
 *  and counter stay as shared decor. Presentation only; dimming
 *  for practice focus is the stage overlay's job. */
const props = withDefaults(defineProps<KitchenSceneProps>(), {
  mode: "warm",
});

interface Palette {
  skyTop: string;
  skyBottom: string;
  ground: string;
  groundEdge: string;
  window: string;
  frame: string;
  shelf: string;
  counter: string;
  counterEdge: string;
  cabinet: string;
}

const palettes: Record<StageMode, Palette> = {
  warm: {
    skyTop: "#fff3d6",
    skyBottom: "#ffe1a8",
    ground: "#f2b705",
    groundEdge: "#d98a2b",
    window: "#bfe6f5",
    frame: "#a9714b",
    shelf: "#a9714b",
    counter: "#e4572e",
    counterEdge: "#b96a1e",
    cabinet: "#f7c948",
  },
  cool: {
    skyTop: "#d8f1fb",
    skyBottom: "#b7e3f7",
    ground: "#5fb2dd",
    groundEdge: "#2e8fc4",
    window: "#fffdf7",
    frame: "#2e8fc4",
    shelf: "#2e8fc4",
    counter: "#1b998b",
    counterEdge: "#147a6e",
    cabinet: "#8fd0ee",
  },
  magic: {
    skyTop: "#3b2a63",
    skyBottom: "#5b3a8e",
    ground: "#93579f",
    groundEdge: "#7a4fa3",
    window: "#2b1d33",
    frame: "#c9a7eb",
    shelf: "#c9a7eb",
    counter: "#8e44ad",
    counterEdge: "#5b3a8e",
    cabinet: "#7a4fa3",
  },
  garden: {
    skyTop: "#cdeffd",
    skyBottom: "#e6f9d8",
    ground: "#79c25f",
    groundEdge: "#4d9b3a",
    window: "#fff3d6",
    frame: "#a9714b",
    shelf: "#a9714b",
    counter: "#2fbf71",
    counterEdge: "#1f8a4c",
    cabinet: "#a8dd8a",
  },
};

const palette = computed(() => palettes[props.mode] ?? palettes.warm);
const buntingColors = ["#e83e6b", "#ffd93b", "#2fbf71", "#2e8fc4", "#ef6f9c"];
const bunting = Array.from({ length: 16 }, (_, i) => ({
  x: i * 52,
  color: buntingColors[i % buntingColors.length],
}));
</script>

<template>
  <svg
    class="kitchen-scene"
    viewBox="0 0 800 500"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="stage-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" :stop-color="palette.skyTop" />
        <stop offset="100%" :stop-color="palette.skyBottom" />
      </linearGradient>
    </defs>
    <rect x="0" y="0" width="800" height="380" fill="url(#stage-sky)" />
    <rect x="0" y="380" width="800" height="120" :fill="palette.ground" />
    <rect x="0" y="374" width="800" height="10" :fill="palette.groundEdge" />

    <!-- bunting -->
    <path d="M0 4 Q400 44 800 4" fill="none" stroke="#3d2c29" stroke-width="3" />
    <polygon
      v-for="flag in bunting"
      :key="flag.x"
      :points="`${flag.x},${10 + Math.sin(flag.x / 130) * 8} ${flag.x + 38},${10 + Math.sin((flag.x + 38) / 130) * 8} ${flag.x + 19},${48 + Math.sin((flag.x + 19) / 130) * 8}`"
      :fill="flag.color"
      stroke="#3d2c29"
      stroke-width="3"
      stroke-linejoin="round"
    />

    <!-- window with sun and cloud -->
    <g stroke="#3d2c29" stroke-width="5">
      <rect x="64" y="78" width="190" height="168" rx="14" :fill="palette.window" />
      <line x1="159" y1="78" x2="159" y2="246" :stroke="palette.frame" stroke-width="8" />
      <line x1="64" y1="162" x2="254" y2="162" :stroke="palette.frame" stroke-width="8" />
      <circle cx="112" cy="118" r="24" fill="#ffd93b" />
      <path d="M176 126 a20 15 0 0 1 38-6 a16 12 0 0 1 14 18 h-58 a14 12 0 0 1 6-12Z" fill="#fffdf7" />
    </g>

    <!-- shelf with jars -->
    <g stroke="#3d2c29" stroke-width="4" stroke-linejoin="round">
      <rect x="448" y="150" width="292" height="16" rx="6" :fill="palette.shelf" />
      <rect x="448" y="238" width="292" height="16" rx="6" :fill="palette.shelf" />
      <path d="M478 104 h44 v46 h-44 Z" fill="#ef6f9c" />
      <rect x="486" y="92" width="28" height="14" rx="4" fill="#ffd93b" />
      <path d="M548 96 h52 v54 h-52 Z" fill="#7fc8a9" />
      <rect x="558" y="84" width="32" height="14" rx="4" fill="#e4572e" />
      <path d="M628 108 h40 v42 h-40 Z" fill="#ffd93b" />
      <rect x="636" y="96" width="24" height="14" rx="4" fill="#2e8fc4" />
      <path d="M482 194 h48 v44 h-48 Z" fill="#bfe6f5" />
      <rect x="492" y="182" width="28" height="14" rx="4" fill="#e83e6b" />
      <path d="M562 188 h44 v50 h-44 Z" fill="#ffb3c7" />
      <rect x="571" y="176" width="26" height="14" rx="4" fill="#2fbf71" />
      <path d="M638 198 h56 v40 h-56 Z" fill="#fff3d6" />
      <rect x="652" y="186" width="28" height="14" rx="4" fill="#8e44ad" />
    </g>

    <!-- counter and cabinets -->
    <g stroke="#3d2c29" stroke-width="4" stroke-linejoin="round">
      <rect x="0" y="330" width="800" height="28" :fill="palette.counter" />
      <rect x="0" y="358" width="800" height="12" :fill="palette.counterEdge" />
      <rect x="36" y="380" width="216" height="104" rx="10" :fill="palette.cabinet" />
      <rect x="548" y="380" width="216" height="104" rx="10" :fill="palette.cabinet" />
      <circle cx="228" cy="432" r="8" fill="#fffdf7" />
      <circle cx="572" cy="432" r="8" fill="#fffdf7" />
    </g>

    <!-- magic stars / garden flowers share the decor layer -->
    <g v-if="mode === 'magic'" fill="#ffd93b">
      <path d="M330 96 l6 16 16 2-12 10 4 16-14-9-14 9 4-16-12-10 16-2Z" />
      <path d="M392 196 l5 13 13 2-10 8 3 13-11-7-11 7 3-13-10-8 13-2Z" />
      <circle cx="300" cy="210" r="5" /><circle cx="430" cy="110" r="5" />
    </g>
    <g v-if="mode === 'garden'" stroke="#3d2c29" stroke-width="3">
      <circle cx="330" cy="452" r="10" fill="#ef6f9c" /><circle cx="330" cy="452" r="4" fill="#ffd93b" stroke="none" />
      <circle cx="452" cy="466" r="10" fill="#fffdf7" /><circle cx="452" cy="466" r="4" fill="#ffd93b" stroke="none" />
      <path d="M330 462 v24 M452 476 v18" stroke="#1f8a4c" stroke-width="5" />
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
  transition: opacity 0.35s ease;
}
</style>
