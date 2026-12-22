<script setup lang="ts">
import { computed, toRef } from "vue";
import { useRouter } from "vue-router";

import { useLocationSituationsQuery, useLocationsQuery } from "@/api/queries";
import SituationPicker from "@/components/organisms/map/SituationPicker.vue";
import { hasReceptionScene } from "@/components/organisms/map/locationPlacements";
import SchoolMailboxPage from "@/components/pages/SchoolMailboxPage.vue";
import type { LearningSituationSummary } from "@/interfaces/map";

// Picker route (D09): a place's situations. The location summary
// resolves from the locations query so a deep link works
// without visiting the map first. LearningSituation lists live in the
// query cache keyed by location id (T09, replacing the T02b/T08
// picker id map): returning to a place shows its cached list
// immediately, and a late response only fills its own key.
const props = defineProps<{ id: string }>();
const router = useRouter();

const locationsQuery = useLocationsQuery();
const situationsQuery = useLocationSituationsQuery(toRef(props, "id"));

const location = computed(
  () => locationsQuery.data.value?.find((place) => place.id === props.id) ?? null,
);
const locationError = computed(() => {
  if (locationsQuery.error.value) {
    return locationsQuery.error.value instanceof Error
      ? locationsQuery.error.value.message
      : "情境列表載入失敗";
  }
  if (locationsQuery.data.value && !location.value) return "找不到這個地點";
  return null;
});
const situations = computed(() => situationsQuery.data.value ?? null);
const pickerLoading = computed(() => situationsQuery.isFetching.value);
const pickerError = computed(() =>
  situationsQuery.error.value
    ? situationsQuery.error.value instanceof Error
      ? situationsQuery.error.value.message
      : "情境列表載入失敗"
    : null,
);

function onSelectSituation(situation: LearningSituationSummary) {
  void router.push({ name: "player", params: { id: situation.id } });
}

function backToMap() {
  void router.push({ name: "map" });
}
</script>

<template>
  <SchoolMailboxPage v-if="location && hasReceptionScene(location)" />
  <SituationPicker
    v-else-if="location"
    :location="location"
    :situations="situations"
    :loading="pickerLoading"
    :error="pickerError"
    @select-situation="onSelectSituation"
    @back-to-map="backToMap"
    @retry="() => situationsQuery.refetch()"
  />
  <div v-else-if="locationError" class="app-load-state">
    <p class="app-load-error">情境列表載入失敗：{{ locationError }}</p>
    <button type="button" @click="() => locationsQuery.refetch()">再試一次</button>
    <button type="button" @click="backToMap">回地圖</button>
  </div>
  <div v-else class="app-load-state">
    <p>載入中…</p>
  </div>
</template>
