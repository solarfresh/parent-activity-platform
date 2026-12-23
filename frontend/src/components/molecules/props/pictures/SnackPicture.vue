<script setup lang="ts">
import { propKeys as propIds } from "@/constants/vocabularyKeys";
import { vocabularyKeyOrSelf } from "@/state/vocabularyCatalog";

import EggTartPicture from "./EggTartPicture.vue";
import MilkCustardPicture from "./MilkCustardPicture.vue";

/**
 * Finished snack (R4b, D06): one prop id with parameters — `kind`
 * follows the derived product record, `sauce` the sauce choice —
 * instead of one picture id per combination. Unknown kinds draw
 * the egg tart rather than blanking; load validation guards ids.
 */
const props = defineProps<{ kind?: string; sauce?: string }>();
</script>

<template>
  <MilkCustardPicture v-if="props.kind && vocabularyKeyOrSelf(props.kind) === propIds.milkCustard" :sauce="props.sauce" />
  <EggTartPicture v-else :sauce="props.sauce" />
  <!-- Sauce pour (R5): a stream falls onto the snack while the
       sauce parameter is set, coloured by the chosen sauce. -->
  <g v-if="props.sauce" class="sauce-pour" aria-hidden="true">
    <path
      class="sauce-stream"
      d="M100 6 Q96 34 100 62"
      fill="none"
      :stroke="props.sauce === 'caramel' ? '#c47b3a' : '#ff5d8f'"
      stroke-width="9"
      stroke-linecap="round"
    />
    <circle
      class="sauce-drop"
      cx="100"
      cy="70"
      r="6"
      :fill="props.sauce === 'caramel' ? '#c47b3a' : '#ff5d8f'"
      stroke="none"
    />
  </g>
</template>

<style scoped>
.sauce-stream {
  stroke-dasharray: 14 10;
  animation: sauce-flow 0.7s linear infinite;
}
.sauce-drop {
  transform-origin: 100px 70px;
  animation: sauce-splash 0.7s ease-out infinite;
}
@keyframes sauce-flow {
  to {
    stroke-dashoffset: -24;
  }
}
@keyframes sauce-splash {
  0% {
    transform: scale(0.5);
    opacity: 0.9;
  }
  100% {
    transform: scale(1.7);
    opacity: 0;
  }
}
</style>
