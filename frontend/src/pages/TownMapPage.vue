<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";

import { getLocations } from "@/api/locationApi";
import TownMap from "@/components/organisms/map/TownMap.vue";
import type { LocationSummary } from "@/interfaces/map";

// Map route (D08): opening the platform shows the Strawberry
// Town map directly; tapping a place routes to its picker.
const router = useRouter();
const locations = ref<LocationSummary[] | null>(null);
const loadError = ref<string | null>(null);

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
  void router.push({ name: "picker", params: { id: location.id } });
}

onMounted(load);
</script>

<template>
  <TownMap
    v-if="locations"
    :locations="locations"
    @select-location="onSelectLocation"
  />
  <div v-else-if="loadError" class="app-load-state">
    <p class="app-load-error">地圖載入失敗：{{ loadError }}</p>
    <button type="button" @click="load">再試一次</button>
  </div>
  <div v-else class="app-load-state">
    <p>載入中…</p>
  </div>
</template>
