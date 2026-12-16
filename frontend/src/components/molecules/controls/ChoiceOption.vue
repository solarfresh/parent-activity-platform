<script setup lang="ts">
import PropPicture from "@/components/molecules/props/PropPicture.vue";
import type {
  ChoiceOptionEmits,
  ChoiceOptionProps,
} from "@/interfaces/controls";

/**
 * One option of a choice (T23), e.g. one side of a two-way choice.
 * Separate implementation from MaterialTrayItem (one material on the
 * tray) and PictureButton (generic action) by design boundary.
 * State comes from the flow: locked is truly not tappable, selected
 * does not emit again, and the flow may move selected back to
 * available while the choice can still be changed.
 */
const props = withDefaults(defineProps<ChoiceOptionProps>(), {
  state: "available",
});
const emit = defineEmits<ChoiceOptionEmits>();

function onTap() {
  if (props.state !== "available") return;
  emit("select", props.option.id);
}
</script>

<template>
  <button
    type="button"
    class="choice-option"
    :class="`is-${state}`"
    :disabled="state !== 'available'"
    :aria-label="option.name"
    :aria-pressed="state === 'selected'"
    @click="onTap"
  >
    <span class="choice-option__picture" aria-hidden="true">
      <PropPicture :picture-id="option.pictureId" />
    </span>
    <span class="choice-option__name">{{ option.name }}</span>
    <span v-if="state === 'selected'" class="choice-option__badge" aria-hidden="true">✓</span>
  </button>
</template>

<style scoped>
.choice-option {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-width: var(--controls-option-min-size);
  min-height: var(--controls-option-min-size);
  padding: 14px;
  border: 4px solid transparent;
  border-radius: 24px;
  background: rgba(255, 255, 255, 0.85);
  cursor: pointer;
  transition:
    transform var(--controls-state-duration) ease,
    opacity var(--controls-state-duration) ease,
    filter var(--controls-state-duration) ease,
    border-color var(--controls-state-duration) ease;
}
.choice-option__picture {
  width: calc(var(--controls-option-picture-size) * 1.5);
  aspect-ratio: 5 / 4;
}
.choice-option__name {
  font-size: 0.9rem;
  color: #555;
}
.choice-option__badge {
  position: absolute;
  top: 4px;
  right: 10px;
  font-size: 1.4rem;
  color: #2f6f4e;
  font-weight: bold;
}
.choice-option.is-available:hover { transform: scale(1.06); }
.choice-option.is-selected {
  border-color: #2f6f4e;
  transform: scale(1.08);
  cursor: default;
}
.choice-option.is-locked {
  opacity: 0.4;
  filter: grayscale(1);
  cursor: default;
}
</style>
