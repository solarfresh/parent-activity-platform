<script setup lang="ts">
import { inject, onBeforeUnmount, ref } from "vue";

import { stageAnchorKey } from "@/interfaces/scene";

/**
 * Anchor wrapper (T25 split, 2026-12-15): registers its element
 * centre with the stage anchor registry under the given id
 * (tray/bowl/plate/character), unregisters on unmount. Lives in
 * the scene domain as a molecule because it is the registration
 * end of the stage anchor contract (stageAnchorKey); the
 * assembling page assigns ids and layout positions, flights
 * resolve actual element positions at flight time. Must be used
 * inside CartoonStage so it can inject the registry; without a
 * registry it renders as a plain positioned wrapper.
 */
const props = defineProps<{ anchorId: string }>();

const registry = inject(stageAnchorKey, null);
const el = ref<HTMLElement | null>(null);

const getPosition = (stageRect: DOMRect) => {
  if (!el.value) return null;
  const rect = el.value.getBoundingClientRect();
  return {
    x: (rect.left + rect.width / 2 - stageRect.left) / stageRect.width,
    y: (rect.top + rect.height / 2 - stageRect.top) / stageRect.height,
  };
};

// Register lazily on first measure: the element exists by then,
// and unmount cleanup is handled by re-registration per mount.
const register = () => registry?.register(props.anchorId, getPosition);
register();
onBeforeUnmount(() => registry?.unregister(props.anchorId));
</script>

<template>
  <div ref="el" class="anchor-box" @vue:mounted="register">
    <slot />
  </div>
</template>

<style scoped>
.anchor-box {
  position: absolute;
}
</style>
