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
import townArt from "@/assets/map/town.webp";
import { useAuthStore } from "@/stores/auth";
const auth = useAuthStore();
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
    <img class="town-scene" :src="townArt" alt="" />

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
      <span class="place-label">{{ location.name }}</span>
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
      <span class="place-label">公告欄</span>
    </button>
  <button v-if="auth.user" type="button" class="place shelter" @click="auth.logout()">
      <span class="place-label">離開小鎮</span>
    </button>
  </section>
</template>

<style scoped>
.town-map{position:relative;width:min(100vw,calc(100dvh*16/9));aspect-ratio:16/9;margin:auto;
  overflow: hidden;
  background:#fdf6e9;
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
.shelter{left:76%;top:78%}
.notice-board {
  left: 43%;
  top: 68%;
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
.place-picture{display:none}
.place-label{background:rgba(255,248,236,.96);color:#5b3a22;font-family:var(--font-body);font-weight:700;border-radius:999px;padding:.45rem 1.2rem;box-shadow:0 2px 8px rgba(91,58,34,.25)}
.place-picture-old {
  width: clamp(120px, 26vw, 220px);
  height: auto;
  display: block;
  filter: drop-shadow(0 4px 0 rgb(61 44 41 / 0.25));
}
</style>
