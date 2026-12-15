<script setup lang="ts">
import MaterialTrayItem from "@/components/molecules/props/MaterialTrayItem.vue";
import type { MaterialTrayEmits, MaterialTrayProps } from "@/interfaces/props";

/** Material tray organism (T21): presents the materials and reports
 *  selection; the flow decides what selection means. */
const props = withDefaults(defineProps<MaterialTrayProps>(), {
  states: () => ({}),
});
const emit = defineEmits<MaterialTrayEmits>();
</script>

<template>
  <div class="material-tray">
    <MaterialTrayItem
      v-for="item in props.items"
      :key="item.id"
      :item="item"
      :state="props.states[item.id] ?? 'available'"
      @select="(id) => emit('select', id)"
    />
  </div>
</template>

<style scoped>
.material-tray {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--props-tray-gap);
  padding: var(--props-tray-gap);
  border-radius: 24px;
  background: rgba(255, 251, 240, 0.85);
}
</style>
