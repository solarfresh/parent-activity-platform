<script setup lang="ts">
import { computed, onMounted, ref } from "vue";

import { getEpisodeScript } from "@/api/episodeApi";
import { getLocationEpisodes, getLocations } from "@/api/locationApi";
import { propPictureIds } from "@/components/molecules/props/propPictures";
import EpisodePicker from "@/components/organisms/map/EpisodePicker.vue";
import TownMap from "@/components/organisms/map/TownMap.vue";
import { sceneBackgroundIds } from "@/components/organisms/scene/sceneBackgrounds";
import { validateScript } from "@/composables/useScriptFlow";
import type { ScriptData } from "@/interfaces/flow";
import type {
  EpisodeSummary,
  LocationSummary,
  PickerEpisodeMap,
} from "@/interfaces/map";
import InteractiveCartoon from "@/pages/InteractiveCartoon.vue";
import {
  applyPickerLoadError,
  applyPickerLoadSuccess,
  backToMap as navBackToMap,
  beginPickerLoad,
  initialNavigation,
  pickerSlotFor,
  playerKey,
  replayEpisode,
  retryPickerLoad,
  scriptLoaded,
  selectEpisode,
  selectLocation,
  type AppNavigation,
} from "@/state/appNavigation";

// F1-F3 (US-013 D08-D10): opening the platform shows the
// Strawberry Town map directly; tapping a place opens episode
// picking; tapping an episode loads its script into the player.
// Playback stops at the ending and the parent goes back to the
// map or replays — replay reloads the script (option A) so the
// player remounts with fresh flow state. Screen transitions live
// in state/appNavigation.ts; this component fetches and renders.
//
// The player must not mount before the fetched script passes
// validateScript against the frontend picture/background
// registries (optimization T01): validation inside the player's
// setup throws during mount and leaves a blank page, while
// validating here routes an invalid script to the load-error
// screen with retry and back-to-map. Do not drop this call when
// rewiring App — it was lost once in the F3 rewrite.
const nav = ref<AppNavigation>(initialNavigation);

const locations = ref<LocationSummary[] | null>(null);
const loadError = ref<string | null>(null);

// Picker episodes by location id (T02b): each place keeps its
// own slot, so returning shows its previous list while it reloads
// and a late response never overwrites another place's list.
const pickerSlots = ref<PickerEpisodeMap>({});
const pickerSlot = computed(() =>
  nav.value.location
    ? pickerSlotFor(pickerSlots.value, nav.value.location.id)
    : null,
);

const script = ref<ScriptData | null>(null);
const scriptError = ref<string | null>(null);

async function load() {
  loadError.value = null;
  try {
    locations.value = await getLocations();
  } catch (error) {
    loadError.value =
      error instanceof Error ? error.message : "地圖載入失敗";
  }
}

/** (Re)load a place's episodes into its own slot (T02b, option
 *  A: reload on every entry, previous list keeps showing with a
 *  loading indicator). The T02a counter captured here is the
 *  slot's load generation: a late response writes back into this
 *  place's slot only, and an older attempt for the same place is
 *  dropped instead of overwriting the retry. */
async function loadPickerEpisodes(location: LocationSummary) {
  const pickerLoadCount = nav.value.pickerLoadCount;
  pickerSlots.value = beginPickerLoad(
    pickerSlots.value,
    location.id,
    pickerLoadCount,
  );
  try {
    const episodes = await getLocationEpisodes(location.id);
    pickerSlots.value = applyPickerLoadSuccess(
      pickerSlots.value,
      location.id,
      pickerLoadCount,
      episodes,
    );
  } catch (error) {
    pickerSlots.value = applyPickerLoadError(
      pickerSlots.value,
      location.id,
      pickerLoadCount,
      error instanceof Error ? error.message : "選集載入失敗",
    );
  }
}

function onSelectLocation(location: LocationSummary) {
  nav.value = selectLocation(nav.value, location);
  void loadPickerEpisodes(location);
}

function retryPicker() {
  const location = nav.value.location;
  if (!location) return;
  nav.value = retryPickerLoad(nav.value);
  void loadPickerEpisodes(location);
}

function backToMap() {
  nav.value = navBackToMap(nav.value);
  // Picker slots stay: returning to a place shows its previous
  // list while it reloads (T02b).
  script.value = null;
  scriptError.value = null;
}

/** Fetch the current episode's script (first play and replay
 *  alike); a response that arrives after back-to-map is dropped
 *  by the navigation state instead of resurrecting playback. */
async function loadScript() {
  const episode = nav.value.episode;
  if (!episode) return;
  const loadCount = nav.value.loadCount;
  script.value = null;
  scriptError.value = null;
  try {
    const loaded = await getEpisodeScript(episode.id);
    if (nav.value.loadCount !== loadCount) return;
    // Validate before mounting the player (see header comment);
    // a throw lands in the catch below and shows the error screen.
    validateScript(loaded, propPictureIds, sceneBackgroundIds);
    script.value = loaded;
    nav.value = scriptLoaded(nav.value);
  } catch (error) {
    if (nav.value.loadCount !== loadCount) return;
    scriptError.value =
      error instanceof Error ? error.message : "劇本載入失敗";
  }
}

function onSelectEpisode(episode: EpisodeSummary) {
  nav.value = selectEpisode(nav.value, episode);
  void loadScript();
}

function onReplay() {
  nav.value = replayEpisode(nav.value);
  void loadScript();
}

onMounted(load);
</script>

<template>
  <InteractiveCartoon
    v-if="nav.screen === 'playing' && script"
    :key="playerKey(nav)"
    :script="script"
    @back-to-map="backToMap"
    @replay="onReplay"
  />
  <template v-else-if="nav.screen === 'loading-script'">
    <div v-if="scriptError" class="app-load-state">
      <p class="app-load-error">劇本載入失敗：{{ scriptError }}</p>
      <button type="button" @click="loadScript">再試一次</button>
      <button type="button" @click="backToMap">回地圖</button>
    </div>
    <div v-else class="app-load-state">
      <p>載入中…</p>
    </div>
  </template>
  <template v-else-if="nav.screen === 'picker' && nav.location && pickerSlot">
    <EpisodePicker
      :location="nav.location"
      :episodes="pickerSlot.episodes"
      :loading="pickerSlot.loading"
      :error="pickerSlot.error"
      @select-episode="onSelectEpisode"
      @back-to-map="backToMap"
      @retry="retryPicker"
    />
  </template>
  <template v-else-if="locations">
    <TownMap :locations="locations" @select-location="onSelectLocation" />
  </template>
  <div v-else-if="loadError" class="app-load-state">
    <p class="app-load-error">地圖載入失敗：{{ loadError }}</p>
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
.app-load-error {
  white-space: pre-line;
}
</style>
