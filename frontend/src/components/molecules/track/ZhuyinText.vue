<script setup lang="ts">
import { computed } from "vue";

/**
 * Zhuyin with tone marks set superscript at the upper right
 * (Q04, R4b): a symbol like ㄚˇ is two characters, and rendering
 * them at one size puts the tone mark inline at full height,
 * which reads as a separate symbol. Each tone mark (ˊ ˇ ˋ ˙)
 * shrinks and rises beside its symbol, as in printed zhuyin.
 * Used by the practice track stops, choice cards, and the
 * speech bubble's zhuyin line.
 */
const props = defineProps<{ text: string }>();

const TONES = new Set(["ˊ", "ˇ", "ˋ", "˙"]);
const parts = computed(() =>
  [...props.text].map((char) => ({ char, tone: TONES.has(char) })),
);
</script>

<template>
  <span class="zhuyin-text">
    <span
      v-for="(part, index) in parts"
      :key="index"
      :class="{ 'zhuyin-text__tone': part.tone }"
      >{{ part.char }}</span
    >
  </span>
</template>

<style scoped>
.zhuyin-text {
  white-space: nowrap;
}
.zhuyin-text__tone {
  font-size: 0.45em;
  vertical-align: super;
  margin-left: -0.08em;
}
</style>
