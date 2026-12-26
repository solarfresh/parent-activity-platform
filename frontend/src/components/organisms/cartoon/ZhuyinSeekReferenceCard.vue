<script setup lang="ts">
import { SEEK_CONSTANTS } from "@/composables/cartoon/useSeekSegment";

/** The S3 reference card (US-069): the glyph the child is
 *  looking for, on its own card next to the picture card.
 *  This is the zhuyin seek usage's own presentation — the
 *  generic seek view only positions it through its
 *  reference slot (US-080 T07c). */
defineProps<{
  glyph: string;
}>();

const glyphFontSize = `calc(min(100vw, 177.78dvh) * ${SEEK_CONSTANTS.glyphFontRatio})`;
</script>

<template>
  <div class="seek-glyph-card" aria-hidden="true">
    <span>{{ glyph }}</span>
  </div>
</template>

<style scoped>
.seek-glyph-card {
  width: 100%;
  height: 100%;
  background: #fdf6ec;
  border: 3px solid #b4552d;
  border-radius: 6% / 5%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6px 18px rgba(91, 58, 34, 0.25);
}

.seek-glyph-card span {
  font-family: "Noto Sans TC", "Noto Sans CJK TC", sans-serif;
  font-weight: 900;
  color: #a5482d;
  font-size: v-bind(glyphFontSize);
  line-height: 1;
}
</style>
