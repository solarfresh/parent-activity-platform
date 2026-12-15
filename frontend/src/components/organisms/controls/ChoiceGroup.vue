<script setup lang="ts">
import ChoiceOption from "@/components/molecules/controls/ChoiceOption.vue";
import type {
  ChoiceGroupEmits,
  ChoiceGroupProps,
} from "@/interfaces/controls";

/**
 * A set of choice options (T23), used for two-way choices and
 * outfit picking alike. The flow owns the option list and each
 * option's state, including moving selected back to available while
 * the choice can still be changed and locking when the story
 * reacts. This component only presents and reports the tapped id.
 */
withDefaults(defineProps<ChoiceGroupProps>(), {
  states: () => ({}),
});
const emit = defineEmits<ChoiceGroupEmits>();
</script>

<template>
  <div class="choice-group" role="group">
    <ChoiceOption
      v-for="option in options"
      :key="option.id"
      :option="option"
      :state="states[option.id] ?? 'available'"
      @select="emit('select', $event)"
    />
  </div>
</template>

<style scoped>
.choice-group {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--controls-option-gap);
}
</style>
