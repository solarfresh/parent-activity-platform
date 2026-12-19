<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";

import { getEpisodeScript } from "@/api/episodeApi";
import { propPictureIds } from "@/components/molecules/props/propPictures";
import { sceneBackgroundIds } from "@/components/organisms/scene/sceneBackgrounds";
import { validateScript } from "@/composables/useScriptFlow";
import type { ScriptData } from "@/interfaces/flow";
import InteractiveCartoon from "@/pages/InteractiveCartoon.vue";

// Player route (D10): loads the episode's script into the
// player; playback stops at the ending and the parent goes back
// to the map or replays — replay reloads the script (option A)
// so the player remounts with fresh flow state. Playback state
// stays in the player component, never in the URL (T07 A).
//
// The player must not mount before the fetched script passes
// validateScript against the frontend picture/background
// registries (optimization T01): validation inside the player's
// setup throws during mount and leaves a blank page, while
// validating here routes an invalid script to the load-error
// screen with retry and back-to-map. Do not drop this call when
// rewiring — it was lost once in the F3 App rewrite.
const props = defineProps<{ id: string }>();
const router = useRouter();

const script = ref<ScriptData | null>(null);
const scriptError = ref<string | null>(null);
/** How many times a script load has started; replay increments
 *  it so the player key never repeats and a stale response from
 *  an earlier load is dropped. */
const loadCount = ref(0);

/** Fetch the episode's script (first play and replay alike); a
 *  response that arrives after leaving or replaying is dropped
 *  by the load counter instead of resurrecting playback. */
async function loadScript() {
  loadCount.value += 1;
  const currentLoad = loadCount.value;
  script.value = null;
  scriptError.value = null;
  try {
    const loaded = await getEpisodeScript(props.id);
    if (loadCount.value !== currentLoad) return;
    // Validate before mounting the player (see header comment);
    // a throw lands in the catch below and shows the error screen.
    validateScript(loaded, propPictureIds, sceneBackgroundIds);
    script.value = loaded;
  } catch (error) {
    if (loadCount.value !== currentLoad) return;
    scriptError.value =
      error instanceof Error ? error.message : "劇本載入失敗";
  }
}

function onReplay() {
  void loadScript();
}

function backToMap() {
  void router.push({ name: "map" });
}

onMounted(loadScript);
watch(() => props.id, loadScript);
</script>

<template>
  <InteractiveCartoon
    v-if="script"
    :key="`${props.id}:${loadCount}`"
    :script="script"
    @back-to-map="backToMap"
    @replay="onReplay"
  />
  <div v-else-if="scriptError" class="app-load-state">
    <p class="app-load-error">劇本載入失敗：{{ scriptError }}</p>
    <button type="button" @click="loadScript">再試一次</button>
    <button type="button" @click="backToMap">回地圖</button>
  </div>
  <div v-else class="app-load-state">
    <p>載入中…</p>
  </div>
</template>
