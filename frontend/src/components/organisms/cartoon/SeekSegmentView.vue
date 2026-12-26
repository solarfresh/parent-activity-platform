<script setup lang="ts">
import CapsuleButton from "@/components/molecules/controls/CapsuleButton.vue";
import { SEEK_CONSTANTS } from "@/composables/cartoon/useSeekSegment";
import type { SeekPresentation } from "@/interfaces/flow";

/** Presentation for the seek segment (US-080 T05,
 *  neutralised in T07c): the picture card with its hotspot,
 *  glow and found state, plus the segment's done-state
 *  controls. The module hands this view a neutral
 *  presentation — picture, hotspot and reveal geometry,
 *  state flags — and the view renders it without knowing
 *  what is being looked for. The reference card (what to
 *  look for) and the revealed mark are the usage's own
 *  components, supplied through the slots; the view only
 *  positions them. State and handlers live in
 *  useSeekSegment; this view reports taps and control
 *  presses back. Unlike the choice view's option cards,
 *  these cards are the segment's own stage content — no
 *  scene layer competes with them — so they live here
 *  rather than in the player's layer loop. */
defineProps<{
  presentation: SeekPresentation;
  done: boolean;
  canSwap: boolean;
  controlsDisabled: boolean;
}>();

const emit = defineEmits<{
  tapWrong: [];
  tapHotspot: [];
  swap: [];
  advance: [];
}>();

const cardTop = `${SEEK_CONSTANTS.cardTopPct}%`;
const cardHeight = `${SEEK_CONSTANTS.cardHeightPct}%`;
const referenceLeft = `${SEEK_CONSTANTS.glyphCardLeftPct}%`;
const imageCardLeft = `${SEEK_CONSTANTS.imageCardLeftPct}%`;
</script>

<template>
  <div class="layered-seek">
    <div class="seek-reference-slot">
      <slot name="reference" />
    </div>
    <div class="seek-image-card">
      <img :src="presentation.picture.src" :alt="presentation.picture.label" />
      <button
        type="button"
        class="seek-card-tap"
        aria-label="點卡片找一找"
        @click="emit('tapWrong')"
      ></button>
      <button
        type="button"
        class="seek-hotspot"
        :class="{
          'seek-hotspot--glow': presentation.glow && !presentation.found,
          'seek-hotspot--found': presentation.found,
        }"
        :style="{
          left: `${presentation.hotspot.x}%`,
          top: `${presentation.hotspot.y}%`,
          width: `${presentation.hotspot.w}%`,
          height: `${presentation.hotspot.h}%`,
        }"
        :aria-label="presentation.hotspotLabel"
        @click="emit('tapHotspot')"
      ></button>
      <div
        v-if="presentation.found"
        class="seek-reveal-slot"
        :style="{
          left: `${presentation.reveal.x}%`,
          top: `${presentation.reveal.y}%`,
        }"
      >
        <slot name="reveal" />
      </div>
    </div>
  </div>
  <div v-if="done" class="seek-end">
    <CapsuleButton
      v-if="canSwap"
      :disabled="controlsDisabled"
      @click="emit('swap')"
    >
      換一張卡
    </CapsuleButton>
    <CapsuleButton :disabled="controlsDisabled" @click="emit('advance')">
      繼續
    </CapsuleButton>
  </div>
</template>

<style scoped>
/* S3 seek: reference card and image card side by side, same
   height, the pair is the scene's focus; characters stay at
   the edges from the pick scene. Card boxes keep the
   artwork's 4:5 aspect so hotspot percentages map onto the
   picture itself. */
.layered-seek {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.seek-reference-slot,
.seek-image-card {
  position: absolute;
  top: v-bind(cardTop);
  height: v-bind(cardHeight);
  aspect-ratio: 4 / 5;
  transform: translate(-50%, -50%);
  pointer-events: auto;
}

.seek-reference-slot {
  left: v-bind(referenceLeft);
}

.seek-image-card {
  left: v-bind(imageCardLeft);
}

.seek-image-card img {
  width: 100%;
  height: 100%;
  display: block;
}

.seek-card-tap,
.seek-hotspot {
  position: absolute;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
}

.seek-card-tap {
  inset: 0;
  width: 100%;
  height: 100%;
}

.seek-hotspot {
  border-radius: 18%;
}

.seek-hotspot--glow {
  box-shadow:
    0 0 0 3px rgba(255, 190, 80, 0.9),
    0 0 26px 12px rgba(255, 190, 80, 0.55);
  animation: seek-glow-pulse 1.2s ease-in-out infinite;
}

.seek-hotspot--found {
  background: rgba(255, 200, 90, 0.35);
  box-shadow: 0 0 0 3px rgba(255, 190, 80, 0.9);
}

@keyframes seek-glow-pulse {
  0%,
  100% {
    box-shadow:
      0 0 0 3px rgba(255, 190, 80, 0.9),
      0 0 18px 8px rgba(255, 190, 80, 0.4);
  }
  50% {
    box-shadow:
      0 0 0 3px rgba(255, 190, 80, 0.9),
      0 0 30px 14px rgba(255, 190, 80, 0.65);
  }
}

.seek-reveal-slot {
  position: absolute;
  transform: translate(-50%, -50%);
}

/* Done-state controls, moved in from the player template
   (US-080 T07c): the swap sits in the bottom-right end bar,
   next to advance (owner decision 2026-12-26, replacing the
   US-083 top-right parent-bar placement after its first
   local check). */
.seek-end {
  position: absolute;
  right: 4%;
  bottom: 5%;
  display: flex;
  gap: 0.6rem;
}
</style>
