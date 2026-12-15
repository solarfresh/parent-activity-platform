<script setup lang="ts">
import VButton from "@/components/atoms/VButton.vue";
import type {
  PictureButtonEmits,
  PictureButtonProps,
} from "@/interfaces/controls";

/**
 * Generic picture button (T23): continue, confirm, and the like.
 * Assembled from VButton; the picture itself is the button and the
 * small name is for the co-viewing parent. Audience keeps parent
 * actions visually distinct from child options. What the press does
 * is the flow's decision.
 */
withDefaults(defineProps<PictureButtonProps>(), {
  audience: "child",
  locked: false,
});
const emit = defineEmits<PictureButtonEmits>();
</script>

<template>
  <VButton
    class="picture-button"
    :class="`is-${audience}`"
    :disabled="locked"
    :label="name"
    @press="emit('press')"
  >
    <span class="picture-button__picture" aria-hidden="true">{{ picture }}</span>
    <span class="picture-button__name">{{ name }}</span>
  </VButton>
</template>

<style scoped>
.picture-button__picture {
  font-size: var(--controls-picture-size);
  line-height: 1.1;
}
.picture-button__name {
  font-size: 0.85rem;
  color: #555;
}
.picture-button.is-parent {
  border-color: #8a7f63;
  background: rgba(245, 240, 228, 0.9);
}
.picture-button.is-parent .picture-button__picture {
  font-size: calc(var(--controls-picture-size) * 0.7);
}
</style>
