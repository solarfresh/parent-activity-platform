<script setup lang="ts">
import { SEEK_CONSTANTS } from "@/composables/cartoon/useSeekSegment";

/** The S3 revealed glyph (US-069): once the child finds
 *  where the symbol hides, the glyph floats up at the
 *  reveal point, stretched to the artwork's measured
 *  shape; tapping it replays the symbol's own sound. The
 *  zhuyin seek usage's own presentation — the generic seek
 *  view only positions it through its reveal slot and the
 *  module's state decides when it shows (US-080 T07c). */
defineProps<{
  glyph: string;
  scaleX: number;
  scaleY: number;
}>();

const emit = defineEmits<{
  replay: [];
}>();

const revealedGlyphFontSize = `calc(min(100vw, 177.78dvh) * ${SEEK_CONSTANTS.revealedGlyphFontRatio})`;
</script>

<template>
  <button
    type="button"
    class="seek-revealed-glyph"
    aria-label="點符號再聽一次"
    @click="emit('replay')"
  >
    <span
      class="seek-revealed-glyph__inner"
      :style="{ transform: `scale(${scaleX}, ${scaleY})` }"
      >{{ glyph }}</span
    >
  </button>
</template>

<style scoped>
.seek-revealed-glyph {
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  font-family: "Noto Sans TC", "Noto Sans CJK TC", sans-serif;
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
