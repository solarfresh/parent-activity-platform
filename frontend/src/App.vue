<script setup lang="ts">
import InteractiveCartoon from "@/pages/InteractiveCartoon.vue";
import { eggTartScript } from "@/scripts/eggTartScript";

// Temporary (T25, decided 2026-12-15): App plays the egg-tart
// episode directly so visual and voice can be verified on a real
// device. The previous four-tab material page is in git history;
// the amusement-park entry (T15) replaces this.
</script>

<template>
  <InteractiveCartoon :script="eggTartScript" />
</template>
