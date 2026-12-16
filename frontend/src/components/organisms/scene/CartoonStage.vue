<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from "vue";

import { useAnchorRegistry } from "@/composables/useAnchorRegistry";
import { useFlight } from "@/composables/useFlight";
import type {
  CartoonStageEmits,
  CartoonStageProps,
} from "@/interfaces/scene";

/**
 * Stage skeleton organism (T22), in the scene domain by decision
 * (2026-12-15: no separate template layer). Assembly only: fixed
 * layering — background, content, dim overlay, flight layer,
 * overlay slot on top so parent text and buttons stay readable
 * while dimmed, and practice elements that must stay bright
 * above the dim layer (the zhuyin track) belong there too —
 * plus dimmed focus and scene cross-fades.
 *
 * Anchor registration and flight logic live in useAnchorRegistry
 * and useFlight (split 2026-12-15); this component wires them to
 * its props and renders the flight picture. "flight-done" fires
 * only after the flight finishes; while a flight is performing,
 * new requests are not accepted.
 */
const props = withDefaults(defineProps<CartoonStageProps>(), {
  focus: "normal",
  sceneKey: "",
  flight: null,
  zones: () => ({}),
});
const emit = defineEmits<CartoonStageEmits>();

const stageEl = ref<HTMLElement | null>(null);

const { positionFor } = useAnchorRegistry({
  stageEl,
  zones: () => props.zones,
});

/** Read a duration token (ms) so animation timing stays in tokens.css. */
const tokenDuration = (name: string, fallback: number): number => {
  if (!stageEl.value) return fallback;
  const raw = getComputedStyle(stageEl.value).getPropertyValue(name).trim();
  const value = Number.parseFloat(raw);
  if (!Number.isFinite(value)) return fallback;
  return raw.endsWith("ms") || !raw.endsWith("s") ? value : value * 1000;
};

const { activeFlight } = useFlight({
  flight: () => props.flight,
  positionFor,
  duration: () => tokenDuration("--scene-flight-duration", 900),
  onDone: (request) => emit("flight-done", request),
});

/* Scene cross-fade: only when sceneKey actually changes. */
const transitioning = ref(false);
let transitionTimer: ReturnType<typeof setTimeout> | undefined;

watch(
  () => props.sceneKey,
  (next, previous) => {
    if (next === previous) return;
    transitioning.value = true;
    clearTimeout(transitionTimer);
    transitionTimer = setTimeout(
      () => (transitioning.value = false),
      tokenDuration("--scene-transition-duration", 600),
    );
  },
);

onBeforeUnmount(() => {
  clearTimeout(transitionTimer);
});
</script>

<template>
  <div ref="stageEl" class="cartoon-stage" :class="`is-${focus}`">
    <div class="cartoon-stage__layer cartoon-stage__background">
      <slot name="background" />
    </div>
    <div
      class="cartoon-stage__layer cartoon-stage__content"
      :class="{ 'is-transitioning': transitioning }"
    >
      <slot />
    </div>
    <div class="cartoon-stage__dim" aria-hidden="true" />
    <div class="cartoon-stage__flight-layer" aria-hidden="true">
      <span
        v-if="activeFlight"
        class="cartoon-stage__flight"
        :style="{
          left: `${(activeFlight.started ? activeFlight.to.x : activeFlight.from.x) * 100}%`,
          top: `${(activeFlight.started ? activeFlight.to.y : activeFlight.from.y) * 100}%`,
        }"
      >{{ activeFlight.request.picture }}</span>
    </div>
    <div class="cartoon-stage__layer cartoon-stage__overlay">
      <slot name="overlay" />
    </div>
  </div>
</template>

<style scoped>
.cartoon-stage {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
.cartoon-stage__layer {
  position: absolute;
  inset: 0;
}
.cartoon-stage__background { z-index: 0; }
.cartoon-stage__content {
  z-index: 1;
  transition: opacity var(--scene-transition-duration) var(--scene-transition-easing);
}
.cartoon-stage__content.is-transitioning { opacity: 0.25; }
.cartoon-stage__dim {
  position: absolute;
  inset: 0;
  z-index: 2;
  background: #1c1a14;
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--scene-transition-duration) var(--scene-transition-easing);
}
.cartoon-stage.is-dimmed .cartoon-stage__dim {
  opacity: var(--scene-dim-opacity);
}
.cartoon-stage__flight-layer {
  position: absolute;
  inset: 0;
  z-index: 3;
  pointer-events: none;
}
.cartoon-stage__flight {
  position: absolute;
  transform: translate(-50%, -50%);
  font-size: var(--scene-flight-picture-size);
  line-height: 1;
  transition:
    left var(--scene-flight-duration) var(--scene-flight-easing),
    top var(--scene-flight-duration) var(--scene-flight-easing);
}
.cartoon-stage__overlay { z-index: 4; }
</style>
