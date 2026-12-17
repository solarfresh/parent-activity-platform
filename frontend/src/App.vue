<script setup lang="ts">
import { onMounted, ref } from "vue";

import { getLocations } from "@/api/locationApi";
import TownMap from "@/components/organisms/map/TownMap.vue";
import type { LocationSummary } from "@/interfaces/map";

// F1 (US-013 D08): opening the platform shows the Strawberry Town
// map directly. Selecting a place is the F2 episode-picking entry;
// until F2 lands the selection is announced on the map so the flow
// is visible end to end without pretending playback is wired (F3).
const locations = ref<LocationSummary[] | null>(null);
const loadError = ref<string | null>(null);
const selected = ref<LocationSummary | null>(null);

async function load() {
  loadError.value = null;
  try {
    locations.value = await getLocations();
  } catch (error) {
    loadError.value =
      error instanceof Error ? error.message : "地圖載入失敗";
  }
}

function onSelectLocation(location: LocationSummary) {
  selected.value = location;
}

onMounted(load);
</script>

<template>
  <template v-if="locations">
    <TownMap :locations="locations" @select-location="onSelectLocation" />
    <p v-if="selected" class="selected-note" role="status">
      選了「{{ selected.name }}」，選集即將推出
    </p>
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
