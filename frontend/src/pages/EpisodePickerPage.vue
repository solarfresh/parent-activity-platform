<script setup lang="ts">
import { computed, toRef } from "vue";
import { useRouter } from "vue-router";

import { useLocationEpisodesQuery, useLocationsQuery } from "@/api/queries";
import EpisodePicker from "@/components/organisms/map/EpisodePicker.vue";
import type { EpisodeSummary } from "@/interfaces/map";

// Picker route (D09): a place's episodes. The location summary
// resolves from the locations query so a deep link works
// without visiting the map first. Episode lists live in the
// query cache keyed by location id (T09, replacing the T02b/T08
// picker id map): returning to a place shows its cached list
// immediately, and a late response only fills its own key.
const props = defineProps<{ id: string }>();
const router = useRouter();

const locationsQuery = useLocationsQuery();
const episodesQuery = useLocationEpisodesQuery(toRef(props, "id"));

const location = computed(
  () => locationsQuery.data.value?.find((place) => place.id === props.id) ?? null,
);
const locationError = computed(() => {
  if (locationsQuery.error.value) {
    return locationsQuery.error.value instanceof Error
      ? locationsQuery.error.value.message
      : "選集載入失敗";
  }
  if (locationsQuery.data.value && !location.value) return "找不到這個地點";
  return null;
});
const episodes = computed(() => episodesQuery.data.value ?? null);
const pickerLoading = computed(() => episodesQuery.isFetching.value);
const pickerError = computed(() =>
  episodesQuery.error.value
    ? episodesQuery.error.value instanceof Error
      ? episodesQuery.error.value.message
      : "選集載入失敗"
    : null,
);

function onSelectEpisode(episode: EpisodeSummary) {
  void router.push({ name: "player", params: { id: episode.id } });
}

function backToMap() {
  void router.push({ name: "map" });
}
</script>

<template>
  <EpisodePicker
    v-if="location"
    :location="location"
    :episodes="episodes"
    :loading="pickerLoading"
    :error="pickerError"
    @select-episode="onSelectEpisode"
    @back-to-map="backToMap"
    @retry="() => episodesQuery.refetch()"
  />
  <div v-else-if="locationError" class="app-load-state">
    <p class="app-load-error">選集載入失敗：{{ locationError }}</p>
    <button type="button" @click="() => locationsQuery.refetch()">再試一次</button>
    <button type="button" @click="backToMap">回地圖</button>
  </div>
  <div v-else class="app-load-state">
    <p>載入中…</p>
  </div>
</template>
