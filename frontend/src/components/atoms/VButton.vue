<script setup lang="ts">
import type { VButtonEmits, VButtonProps } from "@/interfaces/controls";

/**
 * Base button atom (T23, built ahead of the atoms stage by decision
 * 2026-12-15): large tap area, press reaction, truly not tappable
 * when disabled. No domain, no story words; content comes through
 * the slot. Variants stay at what this batch needs — no size system
 * is guessed before assembly.
 */
const props = withDefaults(defineProps<VButtonProps>(), {
  disabled: false,
  label: undefined,
});
const emit = defineEmits<VButtonEmits>();

function onTap() {
  if (props.disabled) return;
  emit("press");
}
</script>

<template>
  <button
    type="button"
    class="v-button"
    :disabled="disabled"
    :aria-label="label"
    @click="onTap"
  >
    <slot />
  </button>
</template>

<style scoped>
.v-button {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-width: var(--controls-button-min-size);
  min-height: var(--controls-button-min-size);
  padding: 10px 14px;
  border: 3px solid transparent;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.85);
  cursor: pointer;
  transition:
    transform var(--controls-press-duration) ease,
    opacity var(--controls-press-duration) ease;
}
.v-button:hover:not(:disabled) { transform: scale(1.05); }
.v-button:active:not(:disabled) { transform: scale(0.96); }
.v-button:disabled {
  opacity: 0.4;
  filter: grayscale(1);
  cursor: default;
}
</style>
