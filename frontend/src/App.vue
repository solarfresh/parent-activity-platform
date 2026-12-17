<script setup lang="ts">
import { onErrorCaptured, onMounted, ref } from "vue";

import { getEpisodeScript } from "@/api/episodeApi";
import { propPictureIds } from "@/components/molecules/props/propPictures";
import { sceneBackgroundIds } from "@/components/organisms/scene/sceneBackgrounds";
import { validateScript } from "@/composables/useScriptFlow";
import type { ScriptData } from "@/interfaces/flow";
import InteractiveCartoon from "@/pages/InteractiveCartoon.vue";
import { episodeIds } from "@/vocabularyIds";

// Temporary (T25, decided 2026-12-15): App plays the egg-tart
// episode directly so visual and voice can be verified on a real
// device. The previous four-tab material page is in git history;
// the amusement-park entry (T15) replaces this. The script comes
// from the backend DB through the episode API (src/api/,
// US-024 B2), never by importing script data directly.
const script = ref<ScriptData | null>(null);
const loadError = ref<string | null>(null);

async function load() {
  loadError.value = null;
  try {
    const fetched = await getEpisodeScript(episodeIds.eggTartTransformation);
    // Validate before mounting (candidate 3): an invalid script
    // (unknown picture/background/word id, bad jump, duplicate
    // segment id) lands on the load-error screen with the full
    // problem list instead of throwing inside the player setup
    // and leaving a blank page.
    validateScript(fetched, propPictureIds, sceneBackgroundIds);
    script.value = fetched;
  } catch (error) {
    loadError.value =
      error instanceof Error ? error.message : "劇本載入失敗";
  }
}

// Fallback boundary: anything else thrown while the player mounts
// or plays goes to the same load-error screen, never a blank page.
onErrorCaptured((error) => {
  loadError.value =
    error instanceof Error ? error.message : "劇本載入失敗";
  script.value = null;
  return false;
});

onMounted(load);
</script>

<template>
  <InteractiveCartoon v-if="script" :script="script" />
  <div v-else-if="loadError" class="app-load-state">
    <p class="app-load-error">劇本載入失敗：{{ loadError }}</p>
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

/* The validation problem list is one problem per line; keep the
   line breaks so a parent can screenshot and report it. */
.app-load-error {
  white-space: pre-line;
}
</style>
