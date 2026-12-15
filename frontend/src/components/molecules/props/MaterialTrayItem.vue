<script setup lang="ts">
import type {
  MaterialTrayItemEmits,
  MaterialTrayItemProps,
} from "@/interfaces/props";

/**
 * One material on the tray (T21). The picture itself is the button;
 * state comes from the flow. Locked is truly not tappable and
 * selected does not emit again.
 */
const props = withDefaults(defineProps<MaterialTrayItemProps>(), {
  state: "available",
});
const emit = defineEmits<MaterialTrayItemEmits>();

function onTap() {
  if (props.state !== "available") return;
  emit("select", props.item.id);
}
</script>

<template>
  <button
    type="button"
    class="material-tray-item"
    :class="`is-${state}`"
    :disabled="state !== 'available'"
    :aria-label="item.name"
    @click="onTap"
  >
    <span class="material-tray-item__picture" aria-hidden="true">{{ item.picture }}</span>
    <span class="material-tray-item__name">{{ item.name }}</span>
    <span v-if="state === 'selected'" class="material-tray-item__badge" aria-hidden="true">✓</span>
  </button>
</template>

<style scoped>
.material-tray-item {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 10px;
  border: 3px solid transparent;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.75);
  cursor: pointer;
  transition:
    opacity var(--props-state-duration) ease,
    filter var(--props-state-duration) ease,
    transform var(--props-state-duration) ease;
}
.material-tray-item__picture {
  font-size: var(--props-picture-size);
  line-height: 1.1;
}
.material-tray-item__name {
  font-size: 0.85rem;
  color: #555;
}
.material-tray-item__badge {
  position: absolute;
  top: 2px;
  right: 6px;
  font-size: 1.2rem;
  color: #2f6f4e;
  font-weight: bold;
}
.material-tray-item.is-available:hover { transform: scale(1.06); }
.material-tray-item.is-selected {
  opacity: 0.45;
  border-color: #2f6f4e;
  cursor: default;
}
.material-tray-item.is-locked {
  opacity: 0.4;
  filter: grayscale(1);
  cursor: default;
}
</style>
