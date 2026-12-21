<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";

import { useLocationsQuery } from "@/api/queries";
import TownEmptyState from "@/components/organisms/map/TownEmptyState.vue";
import TownMap from "@/components/organisms/map/TownMap.vue";
import { townMapViewState } from "@/components/organisms/map/townMapState";
import type { LocationSummary } from "@/interfaces/map";

// Map route (D08): opening the platform shows the Strawberry
// Town map directly; tapping a place routes to its picker.
// Locations come from the query cache (T09). An empty locations
// list shows the town empty state instead of a blank map
// (US-042); which face shows is decided by townMapViewState.
const router = useRouter();
const { data: locations, error, refetch } = useLocationsQuery();
const loadError = computed(() =>
  error.value
    ? error.value instanceof Error
      ? error.value.message
      : "地圖載入失敗"
    : null,
);
const viewState = computed(() =>
  townMapViewState(locations.value, loadError.value),
);

function onSelectLocation(location: LocationSummary) {
  void router.push({ name: "picker", params: { id: location.id } });
}
</script>

<template>
  <TownMap
    v-if="viewState === 'map' && locations"
    :locations="locations"
    @select-location="onSelectLocation"
  />
  <TownEmptyState
    v-else-if="viewState === 'empty'"
    @retry="() => refetch()"
  />
  <div v-else-if="viewState === 'error'" class="app-load-state">
    <p class="app-load-error">地圖載入失敗：{{ loadError }}</p>
    <button type="button" @click="() => refetch()">再試一次</button>
  </div>
  <div v-else class="app-load-state">
    <p>載入中…</p>
  </div>
</template>
