<script setup lang="ts">
import { onBeforeUnmount, provide, ref, watch } from "vue";

import {
  stageAnchorKey,
  type AnchorPosition,
  type AnchorPositionGetter,
  type CartoonStageEmits,
  type CartoonStageProps,
  type FlightRequest,
} from "@/interfaces/scene";

/**
 * Stage skeleton organism (T22), in the scene domain by decision
 * (2026-12-15: no separate template layer). Owns fixed layering —
 * background, content, dim overlay, flight layer, overlay slot on
 * top so parent text and buttons stay readable while dimmed —
 * scene cross-fades, and the flight layer.
 *
 * Flight positions come from the anchor registry this stage
 * provides: descendant components register an anchor id with a
 * position getter, unregistered anchors fall back to predefined
 * zones. "flight-done" fires only after the flight finishes; while
 * a flight is performing, new requests are not accepted.
 */
const props = withDefaults(defineProps<CartoonStageProps>(), {
  focus: "normal",
  sceneKey: "",
  flight: null,
  zones: () => ({}),
});
const emit = defineEmits<CartoonStageEmits>();

const stageEl = ref<HTMLElement | null>(null);

/** Fallback zone positions (stage fractions) for unregistered anchors. */
const defaultZones: Record<string, AnchorPosition> = {
  tray: { x: 0.2, y: 0.78 },
  bowl: { x: 0.5, y: 0.62 },
  plate: { x: 0.5, y: 0.72 },
  character: { x: 0.78, y: 0.55 },
};

const anchors = new Map<string, AnchorPositionGetter>();

provide(stageAnchorKey, {
  register: (id, getPosition) => anchors.set(id, getPosition),
  unregister: (id) => anchors.delete(id),
  resolve: (id) => {
    const getter = anchors.get(id);
    if (!getter || !stageEl.value) return null;
    return getter(stageEl.value.getBoundingClientRect());
  },
});

const zoneFor = (id: string): AnchorPosition =>
  props.zones[id] ?? defaultZones[id] ?? { x: 0.5, y: 0.5 };

const positionFor = (id: string): AnchorPosition => {
  const getter = anchors.get(id);
  const measured =
    getter && stageEl.value
      ? getter(stageEl.value.getBoundingClientRect())
      : null;
  return measured ?? zoneFor(id);
};

/** Read a duration token (ms) so animation timing stays in tokens.css. */
const tokenDuration = (name: string, fallback: number): number => {
  if (!stageEl.value) return fallback;
  const raw = getComputedStyle(stageEl.value).getPropertyValue(name).trim();
  const value = Number.parseFloat(raw);
  if (!Number.isFinite(value)) return fallback;
  return raw.endsWith("ms") || !raw.endsWith("s") ? value : value * 1000;
};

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

/* Flight layer. */
interface ActiveFlight {
  request: FlightRequest;
  from: AnchorPosition;
  to: AnchorPosition;
  /** Flips true one frame after mount so the CSS transition runs. */
  started: boolean;
}

const activeFlight = ref<ActiveFlight | null>(null);
let flightTimer: ReturnType<typeof setTimeout> | undefined;
let flightFrame: number | undefined;

watch(
  () => props.flight,
  (request) => {
    if (!request || activeFlight.value) return;
    activeFlight.value = {
      request,
      from: positionFor(request.from),
      to: positionFor(request.to),
      started: false,
    };
    flightFrame = requestAnimationFrame(() => {
      if (activeFlight.value) activeFlight.value.started = true;
    });
    flightTimer = setTimeout(
      () => {
        const done = activeFlight.value?.request;
        activeFlight.value = null;
        if (done) emit("flight-done", done);
      },
      tokenDuration("--scene-flight-duration", 900),
    );
  },
);

onBeforeUnmount(() => {
  clearTimeout(transitionTimer);
  clearTimeout(flightTimer);
  if (flightFrame !== undefined) cancelAnimationFrame(flightFrame);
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
