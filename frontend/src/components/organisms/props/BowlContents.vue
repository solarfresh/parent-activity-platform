<script setup lang="ts">
import type { BowlContentsProps } from "@/interfaces/props";

/** Bowl organism (T21): presents accumulated contents only. The
 *  fly-in layer belongs to the scene stage; here new contents simply
 *  appear with a small pop. */
defineProps<BowlContentsProps>();
</script>

<template>
  <div class="bowl-contents">
    <div class="bowl-contents__items">
      <span
        v-for="(item, index) in contents.slice(0, 8)"
        :key="`${item.id}-${index}`"
        class="bowl-contents__item"
        :aria-label="item.name"
      >{{ item.picture }}</span>
    </div>
    <svg class="bowl-contents__bowl" viewBox="0 0 200 80" aria-hidden="true">
      <path d="M10 10 H190 A90 62 0 0 1 10 10 Z" fill="#7fb3d5" />
      <ellipse cx="100" cy="10" rx="90" ry="10" fill="#a9cce3" />
    </svg>
  </div>
</template>

<style scoped>
.bowl-contents {
  position: relative;
  width: min(320px, 80vw);
  margin: 0 auto;
}
.bowl-contents__items {
  position: absolute;
  inset: -18% 8% auto;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 2px;
  z-index: 1;
}
.bowl-contents__item {
  font-size: calc(var(--props-picture-size) * 0.62);
  line-height: 1;
  animation: bowl-pop var(--props-state-duration) ease;
}
.bowl-contents__bowl { width: 100%; display: block; }
@keyframes bowl-pop {
  from { transform: translateY(-14px) scale(0.6); opacity: 0; }
  to { transform: none; opacity: 1; }
}
</style>
