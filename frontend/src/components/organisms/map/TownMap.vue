<script setup lang="ts">
import {
  describeLocation,
  isUnderConstruction,
  placementFor,
  underConstructionLine,
} from "@/components/organisms/map/locationPlacements";
import { buildingFor } from "@/components/organisms/map/buildings/buildingPictures";
import UnderConstructionOverlay from "@/components/organisms/map/buildings/UnderConstructionOverlay.vue";
import NoticeBoard from "@/components/organisms/map/buildings/NoticeBoard.vue";
import { usePreviewDescribe } from "@/composables/usePreviewDescribe";
import type { TownMapEmits, TownMapProps } from "@/interfaces/map";

/**
 * Strawberry Town map: thick-outline SVG town scene, imagery
 * only, buildings are the clickable areas, no text labels.
 * Roads connect the buildings; the road start at the bottom is
 * the town entrance and the notice board stands beside it.
 * Hover or long press previews by voice, tap selects; selecting
 * emits select-location, the map never plays a situation itself.
 */
const props = defineProps<TownMapProps>();
const emit = defineEmits<TownMapEmits>();

const {
  previewedId,
  describe,
  onPointerEnter,
  onClick,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
  onPointerCancel,
  speak,
} =
  usePreviewDescribe({
    describeText: describeLocation,
    // An under-construction place (no published situation) does
    // not enter the situation list; tapping speaks the defined
    // line through the shared voice, cancelling any preview.
    onSelect: (location) => {
      if (isUnderConstruction(location)) {
        speak(underConstructionLine(location));
      } else {
        emit("select-location", location);
      }
    },
  });

const noticeBoard = { id: "notice-board" };
const board = usePreviewDescribe({
  speakText: speak,
  describeText: () => "公告欄",
  // Board content (recent/favorites, recommendation) is backlog;
  // tapping speaks the name and stays on the map for now.
  onSelect: () => speak("公告欄"),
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
      <!-- Roads from the entrance (bottom center) to each building. -->
      <g fill="none" stroke-linecap="round">
        <path d="M400 500 C400 430 400 380 400 320" stroke="#3d2c29" stroke-width="40" />
        <path d="M400 500 C400 430 400 380 400 320" stroke="#f2d492" stroke-width="30" />
        <path d="M400 340 C320 330 240 320 186 306" stroke="#3d2c29" stroke-width="36" />
        <path d="M400 340 C320 330 240 320 186 306" stroke="#f2d492" stroke-width="26" />
        <path d="M400 340 C480 330 560 320 614 306" stroke="#3d2c29" stroke-width="36" />
        <path d="M400 340 C480 330 560 320 614 306" stroke="#f2d492" stroke-width="26" />
        <path d="M400 320 C400 280 400 250 400 228" stroke="#3d2c29" stroke-width="32" />
        <path d="M400 320 C400 280 400 250 400 228" stroke="#f2d492" stroke-width="22" />
      </g>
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
      @pointerdown="onPointerDown($event, location)"
      @pointerup="onPointerUp"
      @pointerleave="onPointerLeave"
      @pointercancel="onPointerCancel"
      @contextmenu.prevent
    >
      <span class="place-picture-wrap">
        <component :is="buildingFor(location.id)" class="place-picture" />
        <UnderConstructionOverlay
          v-if="isUnderConstruction(location)"
          class="place-overlay"
        />
      </span>
    </button>

    <button
      type="button"
      class="place notice-board"
      :class="{ previewed: board.previewedId.value === noticeBoard.id }"
      aria-label="公告欄"
      @pointerenter="board.onPointerEnter($event, noticeBoard)"
      @focus="board.describe(noticeBoard)"
      @click="board.onClick($event, noticeBoard)"
      @pointerdown="board.onPointerDown($event, noticeBoard)"
      @pointerup="board.onPointerUp"
      @pointerleave="board.onPointerLeave"
      @pointercancel="board.onPointerCancel"
      @contextmenu.prevent
    >
      <NoticeBoard class="place-picture" />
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
  padding: 6px;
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
.notice-board {
  left: 36%;
  top: 84%;
  width: clamp(84px, 16vw, 140px);
}
.place-picture-wrap {
  position: relative;
  display: block;
}
.place-overlay {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.place-picture {
  width: clamp(120px, 26vw, 220px);
  height: auto;
  display: block;
  filter: drop-shadow(0 4px 0 rgb(61 44 41 / 0.25));
}
</style>
