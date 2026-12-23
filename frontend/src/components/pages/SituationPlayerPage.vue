<script setup lang="ts">
import { computed, ref, toRef } from "vue";
import { useRouter } from "vue-router";

import { useSituationScriptQuery } from "@/api/queries";
import InteractiveCartoon from "@/components/pages/InteractiveCartoon.vue";
import LayeredCartoon from "@/components/pages/LayeredCartoon.vue";

// Player route (D10): loads the situation's script into the
// player; playback stops at the ending and the parent goes back
// to the map or replays — replay refetches the script so the
// player remounts with fresh flow state. Playback state stays
// in the player component, never in the URL (T07 A).
//
// The script query validates before data exists (see
// api/queries.ts), so the player never mounts an invalid
// script (optimization T01); a validation failure is the
// load-error screen with retry and back-to-map.
const props = defineProps<{ id: string }>();
const router = useRouter();

const scriptQuery = useSituationScriptQuery(toRef(props, "id"));
const script = computed(() => scriptQuery.data.value ?? null);
const scriptError = computed(() =>
  scriptQuery.error.value
    ? scriptQuery.error.value instanceof Error
      ? scriptQuery.error.value.message
      : "劇本載入失敗"
    : null,
);
/** Replay count; part of the player key so replay remounts. */
const replayCount = ref(0);

async function onReplay() {
  replayCount.value += 1;
  await scriptQuery.refetch();
}

function backToMap() {
  void router.push({ name: "map" });
}
</script>

<template>
  <LayeredCartoon
    v-if="script && !scriptQuery.isFetching.value && script.presentation === 'layered'"
    :key="`${props.id}:layered:${replayCount}`"
    :script="script"
    @back-to-map="backToMap"
    @replay="onReplay"
  />
  <InteractiveCartoon
    v-else-if="script && !scriptQuery.isFetching.value"
    :key="`${props.id}:${replayCount}`"
    :script="script"
    @back-to-map="backToMap"
    @replay="onReplay"
  />
  <div v-else-if="scriptError" class="app-load-state">
    <p class="app-load-error">劇本載入失敗：{{ scriptError }}</p>
    <button type="button" @click="() => scriptQuery.refetch()">再試一次</button>
    <button type="button" @click="backToMap">回地圖</button>
  </div>
  <div v-else class="app-load-state">
    <p>載入中…</p>
  </div>
</template>
