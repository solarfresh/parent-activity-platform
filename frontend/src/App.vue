<script setup lang="ts">
import { onMounted, ref } from "vue";

import { getEpisodeScript } from "@/api/mockEpisodeApi";
import type { ScriptData } from "@/interfaces/flow";
import InteractiveCartoon from "@/pages/InteractiveCartoon.vue";

// Temporary (T25, decided 2026-12-15): App plays the egg-tart
// episode directly so visual and voice can be verified on a real
// device. The previous four-tab material page is in git history;
// the amusement-park entry (T15) replaces this. The script comes
// through the mock episode API (src/api/), the future REST
// boundary, never by importing script data directly.
const script = ref<ScriptData | null>(null);
const loadError = ref<string | null>(null);

async function load() {
  loadError.value = null;
  try {
    script.value = await getEpisodeScript("egg-tart-transformation");
  } catch (error) {
    loadError.value =
      error instanceof Error ? error.message : "劇本載入失敗";
  }
}

onMounted(load);
</script>

<template>
  <InteractiveCartoon v-if="script" :script="script" />
  <div v-else-if="loadError" class="app-load-state">
    <p>劇本載入失敗：{{ loadError }}</p>
    <button type="button" @click="load">再試一次</button>
  </div>
  <div v-else class="app-load-state">
    <p>載入中…</p>
  </div>
</template>

<style scoped>
.app-load-state {
  display: grid;
  place-items: center;
  gap: 12px;
  min-height: 100dvh;
  font-size: 20px;
}
</style>
