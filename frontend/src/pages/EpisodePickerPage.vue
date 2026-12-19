<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";

import { getLocationEpisodes, getLocations } from "@/api/locationApi";
import EpisodePicker from "@/components/organisms/map/EpisodePicker.vue";
import type { EpisodeSummary, LocationSummary } from "@/interfaces/map";
import {
  applyPickerLoadError,
  applyPickerLoadSuccess,
  beginPickerLoad,
  nextPickerLoadCount,
  pickerSlotFor,
  pickerSlots,
} from "@/state/pickerSlots";

// Picker route (D09): a place's episodes. The location summary
// is resolved from the locations API so a deep link to this
// route works without visiting the map first. Episode lists
// live in the shared picker id map (T02b): returning to a place
// shows its previous list while it reloads, and a late response
// writes only its own place's slot.
const props = defineProps<{ id: string }>();
const router = useRouter();

const location = ref<LocationSummary | null>(null);
const locationError = ref<string | null>(null);
const pickerSlot = computed(() => pickerSlotFor(pickerSlots.value, props.id));

async function loadLocation() {
  location.value = null;
  locationError.value = null;
  try {
    const locations = await getLocations();
    location.value = locations.find((place) => place.id === props.id) ?? null;
    if (!location.value) locationError.value = "找不到這個地點";
  } catch (error) {
    locationError.value =
      error instanceof Error ? error.message : "選集載入失敗";
  }
}

/** (Re)load this place's episodes into its own slot (T02b,
 *  option A: reload on every entry, previous list keeps showing
 *  with a loading indicator). The counter captured here is the
 *  slot's load generation: an older attempt for the same place
 *  is dropped instead of overwriting the retry. */
async function loadPickerEpisodes() {
  const locationId = props.id;
  const pickerLoadCount = nextPickerLoadCount();
  pickerSlots.value = beginPickerLoad(
    pickerSlots.value,
    locationId,
    pickerLoadCount,
  );
  try {
    const episodes = await getLocationEpisodes(locationId);
    pickerSlots.value = applyPickerLoadSuccess(
      pickerSlots.value,
      locationId,
      pickerLoadCount,
      episodes,
    );
  } catch (error) {
    pickerSlots.value = applyPickerLoadError(
      pickerSlots.value,
      locationId,
      pickerLoadCount,
      error instanceof Error ? error.message : "選集載入失敗",
    );
  }
}

function retryPicker() {
  void loadPickerEpisodes();
}

function onSelectEpisode(episode: EpisodeSummary) {
  void router.push({ name: "player", params: { id: episode.id } });
}

function backToMap() {
  void router.push({ name: "map" });
}

onMounted(() => {
  void loadLocation();
  void loadPickerEpisodes();
});
watch(
  () => props.id,
  () => {
    void loadLocation();
    void loadPickerEpisodes();
  },
);
</script>

<template>
  <EpisodePicker
    v-if="location"
    :location="location"
    :episodes="pickerSlot.episodes"
    :loading="pickerSlot.loading"
    :error="pickerSlot.error"
    @select-episode="onSelectEpisode"
    @back-to-map="backToMap"
    @retry="retryPicker"
  />
  <div v-else-if="locationError" class="app-load-state">
    <p class="app-load-error">選集載入失敗：{{ locationError }}</p>
    <button type="button" @click="loadLocation">再試一次</button>
    <button type="button" @click="backToMap">回地圖</button>
  </div>
  <div v-else class="app-load-state">
    <p>載入中…</p>
  </div>
</template>
