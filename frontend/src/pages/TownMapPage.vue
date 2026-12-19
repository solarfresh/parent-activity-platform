<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";

import { useLocationsQuery } from "@/api/queries";
import TownMap from "@/components/organisms/map/TownMap.vue";
import type { LocationSummary } from "@/interfaces/map";

// Map route (D08): opening the platform shows the Strawberry
// Town map directly; tapping a place routes to its picker.
// Locations come from the query cache (T09).
const router = useRouter();
const { data: locations, error, refetch } = useLocationsQuery();
const loadError = computed(() =>
  error.value
    ? error.value instanceof Error
      ? error.value.message
      : "地圖載入失敗"
    : null,
);

function onSelectLocation(location: LocationSummary) {
  void router.push({ name: "picker", params: { id: location.id } });
}
</script>

<template>
  <TownMap
    v-if="locations"
    :locations="locations"
    @select-location="onSelectLocation"
  />
  <div v-else-if="loadError" class="app-load-state">
    <p class="app-load-error">地圖載入失敗：{{ loadError }}</p>
    <button type="button" @click="() => refetch()">再試一次</button>
  </div>
  <div v-else class="app-load-state">
    <p>載入中…</p>
  </div>
</template>
