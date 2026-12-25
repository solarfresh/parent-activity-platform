<script setup lang="ts">
import { SEEK_CONSTANTS } from "@/composables/cartoon/useSeekSegment";
import type { ZhuyinSymbol } from "@/constants/zhuyinSymbols";

/** Presentation for the seek segment (US-080 T05): the glyph
 *  card and the image card side by side, with the hotspot, its
 *  glow and the revealed glyph. State and handlers live in
 *  useSeekSegment; this view only receives the picked symbol,
 *  its corner-free artwork and the glow / found flags, and
 *  reports taps back. Unlike the choice view's option cards,
 *  these cards are the segment's own stage content — no scene
 *  layer competes with them — so they live here rather than in
 *  the player's layer loop. */
defineProps<{
  symbol: ZhuyinSymbol;
  picture: { src: string; label: string };
  glow: boolean;
  found: boolean;
}>();

const emit = defineEmits<{
  tapWrong: [];
  tapHotspot: [];
  replaySymbol: [];
}>();

const cardTop = `${SEEK_CONSTANTS.cardTopPct}%`;
const cardHeight = `${SEEK_CONSTANTS.cardHeightPct}%`;
const glyphCardLeft = `${SEEK_CONSTANTS.glyphCardLeftPct}%`;
const imageCardLeft = `${SEEK_CONSTANTS.imageCardLeftPct}%`;
const glyphFontSize = `calc(min(100vw, 177.78dvh) * ${SEEK_CONSTANTS.glyphFontRatio})`;
const revealedGlyphFontSize = `calc(min(100vw, 177.78dvh) * ${SEEK_CONSTANTS.revealedGlyphFontRatio})`;
</script>

<template>
  <div class="layered-seek">
    <div class="seek-glyph-card" aria-hidden="true">
      <span>{{ symbol.glyph }}</span>
    </div>
    <div class="seek-image-card">
      <img :src="picture.src" :alt="picture.label" />
      <button
        type="button"
        class="seek-card-tap"
        aria-label="點卡片找符號"
        @click="emit('tapWrong')"
      ></button>
      <button
        type="button"
        class="seek-hotspot"
        :class="{
          'seek-hotspot--glow': glow && !found,
          'seek-hotspot--found': found,
        }"
        :style="{
          left: `${symbol.seek!.hotspot.x}%`,
          top: `${symbol.seek!.hotspot.y}%`,
          width: `${symbol.seek!.hotspot.w}%`,
          height: `${symbol.seek!.hotspot.h}%`,
        }"
        :aria-label="`符號藏在${symbol.seek!.word}的這裡`"
        @click="emit('tapHotspot')"
      ></button>
      <button
        v-if="found"
        type="button"
        class="seek-revealed-glyph"
        :style="{
          left: `${symbol.seek!.reveal.x}%`,
          top: `${symbol.seek!.reveal.y}%`,
        }"
        aria-label="點符號再聽一次"
        @click="emit('replaySymbol')"
      >
        <span
          class="seek-revealed-glyph__inner"
          :style="{
            transform: `scale(${symbol.seek!.revealScaleX ?? 1}, ${symbol.seek!.revealScaleY ?? 1})`,
          }"
          >{{ symbol.glyph }}</span
        >
      </button>
    </div>
  </div>
</template>

<style scoped>
/* S3 seek: glyph card and image card side by side, same height,
   the pair is the scene's focus; characters stay at the edges
   from the pick scene. Card boxes keep the artwork's 4:5 aspect
   so hotspot percentages map onto the picture itself. */
.layered-seek {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.seek-glyph-card,
.seek-image-card {
  position: absolute;
  top: v-bind(cardTop);
  height: v-bind(cardHeight);
  aspect-ratio: 4 / 5;
  transform: translate(-50%, -50%);
  pointer-events: auto;
}

.seek-image-card {
  left: v-bind(imageCardLeft);
}

.seek-glyph-card {
  left: v-bind(glyphCardLeft);
  background: #fdf6ec;
  border: 3px solid #b4552d;
  border-radius: 6% / 5%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6px 18px rgba(91, 58, 34, 0.25);
}

.seek-glyph-card span {
  font-family: "Noto Serif TC", "Noto Serif CJK TC", serif;
  font-weight: 900;
  color: #a5482d;
  font-size: v-bind(glyphFontSize);
  line-height: 1;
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

.seek-revealed-glyph {
  position: absolute;
  transform: translate(-50%, -50%);
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  font-family: "Noto Serif TC", "Noto Serif CJK TC", serif;
  font-weight: 900;
  color: #a5482d;
  font-size: v-bind(revealedGlyphFontSize);
  line-height: 1;
  text-shadow:
    0 0 6px #fdf6ec,
    0 0 14px #fdf6ec;
  animation: seek-reveal 0.6s ease-out;
}
.seek-revealed-glyph__inner {
  display: inline-block;
}

@keyframes seek-reveal {
  from {
    opacity: 0;
    scale: 0.3;
  }
  to {
    opacity: 1;
    scale: 1;
  }
}
</style>
