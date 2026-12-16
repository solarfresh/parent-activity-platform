<script setup lang="ts">
import EggTartPicture from "./EggTartPicture.vue";
import MilkCustardPicture from "./MilkCustardPicture.vue";

/**
 * Finished snack (R4b, D06): one prop id with parameters — `kind`
 * follows the derived product record, `sauce` the sauce choice —
 * instead of one picture id per combination. Unknown kinds draw
 * the egg tart rather than blanking; load validation guards ids.
 */
defineProps<{ kind?: string; sauce?: string }>();
</script>

<template>
  <MilkCustardPicture v-if="kind === 'milk-custard'" :sauce="sauce" />
  <EggTartPicture v-else :sauce="sauce" />
</template>
