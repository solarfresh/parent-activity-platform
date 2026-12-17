<script setup lang="ts">
import { onMounted, ref } from "vue";

import { getEpisodeScript } from "@/api/episodeApi";
import { getLocationEpisodes, getLocations } from "@/api/locationApi";
import EpisodePicker from "@/components/organisms/map/EpisodePicker.vue";
import TownMap from "@/components/organisms/map/TownMap.vue";
import type { ScriptData } from "@/interfaces/flow";
import type { EpisodeSummary, LocationSummary } from "@/interfaces/map";
import InteractiveCartoon from "@/pages/InteractiveCartoon.vue";
import {
  backToMap as navBackToMap,
  initialNavigation,
  playerKey,
  replayEpisode,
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
const nav = ref<AppNavigation>(initialNavigation);

const locations = ref<LocationSummary[] | null>(null);
const loadError = ref<string | null>(null);

const pickerEpisodes = ref<EpisodeSummary[] | null>(null);
const pickerError = ref<string | null>(null);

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

async function onSelectLocation(location: LocationSummary) {
  nav.value = selectLocation(nav.value, location);
  pickerEpisodes.value = null;
  pickerError.value = null;
  try {
    pickerEpisodes.value = await getLocationEpisodes(location.id);
  } catch (error) {
    pickerError.value =
      error instanceof Error ? error.message : "選集載入失敗";
  }
}

function retryPicker() {
  if (nav.value.location) void onSelectLocation(nav.value.location);
}

function backToMap() {
  nav.value = navBackToMap(nav.value);
  pickerEpisodes.value = null;
  pickerError.value = null;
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
  <template v-else-if="nav.screen === 'picker' && nav.location">
    <EpisodePicker
      v-if="pickerEpisodes"
      :location="nav.location"
      :episodes="pickerEpisodes"
      @select-episode="onSelectEpisode"
      @back-to-map="backToMap"
    />
    <div v-else-if="pickerError" class="app-load-state">
      <p class="app-load-error">選集載入失敗：{{ pickerError }}</p>
      <button type="button" @click="retryPicker">再試一次</button>
      <button type="button" @click="backToMap">回地圖</button>
    </div>
    <div v-else class="app-load-state">
      <p>載入中…</p>
    </div>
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
