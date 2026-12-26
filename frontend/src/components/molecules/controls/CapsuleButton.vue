<script setup lang="ts">
/** The player's capsule button (US-080 T07d): one shared
 *  component for the pill-shaped action buttons the player
 *  core and the segment views used to each carry a scoped
 *  copy of — scoped styles cannot reach across components,
 *  so the spec lives here exactly once. */
defineProps<{
  disabled?: boolean;
}>();

const emit = defineEmits<{
  click: [];
}>();
</script>

<template>
  <button
    type="button"
    class="capsule-button"
    :disabled="disabled"
    @click="emit('click')"
  >
    <slot />
  </button>
</template>

<style scoped>
.capsule-button {
  border: 2px solid #5b3a22;
  background: rgba(255, 248, 236, 0.96);
  color: #5b3a22;
  border-radius: 999px;
  padding: 0.45rem 1.1rem;
  font-weight: 700;
  cursor: pointer;
}

.capsule-button:hover {
  background: #c65d3a;
  color: #fff8ec;
}
</style>
