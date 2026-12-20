<script setup lang="ts">
import {
  describeLocation,
  isUnderConstruction,
  placementFor,
} from "@/components/organisms/map/locationPlacements";
import { usePreviewDescribe } from "@/composables/usePreviewDescribe";
import type { TownMapEmits, TownMapProps } from "@/interfaces/map";

/**
 * Strawberry Town map (F1, option B town scene): a dedicated
 * thick-outline SVG town with places positioned on it. Hovering a
 * place describes it by voice (D06); touch devices have no hover,
 * so the first touch previews the description and a tap on the
 * already-previewed place selects it. Selecting emits
 * select-location for F2 situation picking; the map never plays an
 * situation itself.
 */
const props = defineProps<TownMapProps>();
const emit = defineEmits<TownMapEmits>();

const { previewedId, describe, onPointerEnter, onClick } =
  usePreviewDescribe({
    describeText: describeLocation,
    // An under-construction place (no published situation, D06)
    // does not enter the situation list; its spoken line is
    // defined in D15 and voice wiring is Backlog US-046.
    onSelect: (location) => {
      if (!isUnderConstruction(location)) emit("select-location", location);
    },
  });
</script>

<template>
  <section class="town-map" aria-label="草莓小鎮地圖">
    <svg class="town-scene" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="town-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#aee7ff" />
          <stop offset="100%" stop-color="#fff3d6" />
        </linearGradient>
      </defs>
      <rect width="800" height="500" fill="url(#town-sky)" />
      <g stroke="#3d2c29" stroke-width="5" stroke-linejoin="round">
        <circle cx="716" cy="70" r="36" fill="#ffd93b" />
        <path d="M84 92 a28 20 0 0 1 54-8 a22 17 0 0 1 20 26 h-82 a19 16 0 0 1 8-18Z" fill="#fffdf7" />
        <path d="M356 64 a24 17 0 0 1 46-7 a19 14 0 0 1 16 21 h-70 a16 14 0 0 1 8-14Z" fill="#fffdf7" />
      </g>
      <path d="M0 300 Q200 238 420 292 T800 278 V500 H0 Z" fill="#a8dd8a" stroke="#3d2c29" stroke-width="5" />
      <path d="M0 392 Q260 350 520 382 T800 374 V500 H0 Z" fill="#79c25f" stroke="#3d2c29" stroke-width="5" />
      <path d="M120 500 Q300 400 400 392 Q520 384 680 500 Z" fill="#f2d492" stroke="#3d2c29" stroke-width="5" />
      <g stroke="#3d2c29" stroke-width="5" stroke-linejoin="round">
        <g>
          <rect x="392" y="196" width="18" height="84" rx="8" fill="#8a5a36" />
          <circle cx="401" cy="156" r="52" fill="#4da65a" />
          <circle cx="362" cy="190" r="32" fill="#5cb86a" />
          <circle cx="440" cy="190" r="32" fill="#5cb86a" />
          <circle cx="384" cy="140" r="8" fill="#e4572e" />
          <circle cx="420" cy="168" r="8" fill="#e4572e" />
        </g>
        <g>
          <rect x="36" y="286" width="16" height="64" rx="7" fill="#8a5a36" />
          <circle cx="44" cy="252" r="40" fill="#4da65a" />
        </g>
        <g>
          <rect x="748" y="286" width="16" height="64" rx="7" fill="#8a5a36" />
          <circle cx="756" cy="252" r="40" fill="#4da65a" />
        </g>
      </g>
      <g fill="#ef6f9c" stroke="#3d2c29" stroke-width="3">
        <circle cx="180" cy="446" r="9" />
        <circle cx="620" cy="452" r="9" />
        <circle cx="470" cy="430" r="9" fill="#ffd93b" />
        <circle cx="300" cy="462" r="9" fill="#fffdf7" />
      </g>
      <text x="400" y="52" text-anchor="middle" font-size="34" font-weight="900" fill="#3d2c29">草莓小鎮</text>
    </svg>

    <button
      v-for="(location, index) in props.locations"
      :key="location.id"
      type="button"
      class="place"
      :class="{ previewed: previewedId === location.id }"
      :style="{
        left: `${placementFor(location, index).x * 100}%`,
        top: `${placementFor(location, index).y * 100}%`,
      }"
      :aria-label="describeLocation(location)"
      @pointerenter="onPointerEnter($event, location)"
      @focus="describe(location)"
      @click="onClick($event, location)"
    >
      <svg class="place-picture" viewBox="0 0 120 100" aria-hidden="true">
        <g stroke="#3d2c29" stroke-width="5" stroke-linejoin="round">
          <template v-if="placementFor(location, index).marker === 'home'">
            <path d="M14 52 L60 14 L106 52 L94 52 L94 90 L26 90 L26 52 Z" fill="#fff3d6" />
            <path d="M8 54 L60 10 L112 54 L100 54 L60 22 L20 54 Z" fill="#e4572e" />
            <rect x="50" y="62" width="20" height="28" rx="8" fill="#a9714b" />
            <circle cx="60" cy="44" r="9" fill="#ffd93b" />
          </template>
          <template v-else-if="placementFor(location, index).marker === 'park'">
            <rect x="18" y="34" width="12" height="58" rx="5" fill="#a9714b" />
            <rect x="90" y="34" width="12" height="58" rx="5" fill="#a9714b" />
            <path d="M8 40 Q60 2 112 40 L112 24 Q60 -12 8 24 Z" fill="#1b998b" />
            <circle cx="60" cy="24" r="13" fill="#ffd93b" />
            <path d="M60 16 l2.6 5.2 5.7.8 -4.1 4 1 5.7 -5.2-2.7 -5.2 2.7 1-5.7 -4.1-4 5.7-.8 Z" fill="#e4572e" stroke-width="3" />
            <circle cx="60" cy="72" r="15" fill="#ef6f9c" />
            <path d="M46 64 Q60 74 74 64 M46 80 Q60 70 74 80" fill="none" stroke-width="3.5" />
          </template>
          <template v-else-if="placementFor(location, index).marker === 'school'">
            <rect x="22" y="40" width="76" height="50" rx="6" fill="#fff3d6" />
            <path d="M14 44 L60 16 L106 44 L96 44 L60 24 L24 44 Z" fill="#4a7fb5" />
            <rect x="52" y="62" width="16" height="28" rx="6" fill="#a9714b" />
            <rect x="30" y="52" width="14" height="14" rx="3" fill="#aee7ff" />
            <rect x="76" y="52" width="14" height="14" rx="3" fill="#aee7ff" />
            <path d="M60 16 V4 M60 4 h16 l-4 5 4 5 H60" fill="#ef6f9c" stroke-width="3.5" />
          </template>
          <template v-else>
            <path d="M60 92 C34 64 24 48 24 34 a36 32 0 1 1 72 0 c0 14 -10 30 -36 58Z" fill="#ffd93b" />
            <circle cx="60" cy="36" r="13" fill="#fffdf7" />
          </template>
        </g>
      </svg>
      <span class="place-name">{{ location.name }}</span>
      <span v-if="isUnderConstruction(location)" class="place-status">建設中</span>
    </button>
  </section>
</template>

<style scoped>
.town-map {
  position: relative;
  width: 100%;
  height: 100dvh;
  overflow: hidden;
  background: #aee7ff;
}
.town-scene {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}
.place {
  position: absolute;
  transform: translate(-50%, -50%);
  display: grid;
  justify-items: center;
  gap: 2px;
  padding: 10px 14px;
  border: 4px solid transparent;
  border-radius: 24px;
  background: transparent;
  cursor: pointer;
  font: inherit;
}
.place.previewed,
.place:focus-visible {
  border-color: #3d2c29;
  background: rgb(255 253 247 / 0.82);
  outline: none;
}
.place-picture {
  width: clamp(96px, 22vw, 168px);
  height: auto;
  display: block;
  filter: drop-shadow(0 4px 0 rgb(61 44 41 / 0.25));
}
.place-status {
  font-size: clamp(15px, 2.6vw, 20px);
  font-weight: 900;
  color: #fffdf7;
  background: #e4572e;
  border: 3px solid #3d2c29;
  border-radius: 999px;
  padding: 1px 12px;
}
.place-name {
  font-size: clamp(22px, 4vw, 32px);
  font-weight: 900;
  color: #3d2c29;
  text-shadow: 0 2px 0 #fffdf7;
}
</style>
