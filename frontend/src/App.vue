<script setup lang="ts">
import { onMounted, ref } from "vue";

import { getLocationEpisodes, getLocations } from "@/api/locationApi";
import EpisodePicker from "@/components/organisms/map/EpisodePicker.vue";
import TownMap from "@/components/organisms/map/TownMap.vue";
import type { EpisodeSummary, LocationSummary } from "@/interfaces/map";

// F1+F2 (US-013 D08/D09): opening the platform shows the Strawberry
// Town map directly; tapping a place opens episode picking for that
// place. Selecting an episode is the F3 playback entry; until F3
// lands the selection is announced so the flow is visible end to
// end without pretending playback is wired.
const locations = ref<LocationSummary[] | null>(null);
const loadError = ref<string | null>(null);

const pickerLocation = ref<LocationSummary | null>(null);
const pickerEpisodes = ref<EpisodeSummary[] | null>(null);
const pickerError = ref<string | null>(null);

const selectedEpisode = ref<EpisodeSummary | null>(null);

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
  pickerLocation.value = location;
  pickerEpisodes.value = null;
  pickerError.value = null;
  selectedEpisode.value = null;
  try {
    pickerEpisodes.value = await getLocationEpisodes(location.id);
  } catch (error) {
    pickerError.value =
      error instanceof Error ? error.message : "選集載入失敗";
  }
}

function retryPicker() {
  if (pickerLocation.value) void onSelectLocation(pickerLocation.value);
}

function backToMap() {
  pickerLocation.value = null;
  pickerEpisodes.value = null;
  pickerError.value = null;
  selectedEpisode.value = null;
}

function onSelectEpisode(episode: EpisodeSummary) {
  selectedEpisode.value = episode;
}

onMounted(load);
</script>

<template>
  <template v-if="pickerLocation">
    <EpisodePicker
      v-if="pickerEpisodes"
      :location="pickerLocation"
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
    <p v-if="selectedEpisode" class="selected-note" role="status">
      選了「{{ selectedEpisode.title }}」，播放即將推出
    </p>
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
.selected-note {
  position: fixed;
  left: 50%;
  bottom: 24px;
  transform: translateX(-50%);
  margin: 0;
  padding: 10px 22px;
  border: 3px solid #3d2c29;
  border-radius: 999px;
  background: #fffdf7;
  color: #3d2c29;
  font-size: 20px;
  font-weight: 800;
}
</style>
