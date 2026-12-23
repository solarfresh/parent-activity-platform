<script setup lang="ts">
import { computed } from "vue";

import type { ResolvedEffect } from "@/interfaces/flow";
import { effectKeys as effectIds } from "@/constants/vocabularyKeys";
import { vocabularyKeyOrSelf } from "@/state/vocabularyCatalog";

/**
 * Effect layer (R5): renders the current segment's effect list
 * centrally, as decided in D09 — the script declares effect ids
 * (with parameters) on the segment, the flow resolves them, and
 * this layer draws whatever the script asked for. Components do
 * not invent their own effects, so a later situation reuses the
 * same vocabulary by writing the same ids.
 *
 * Known ids (UUIDs bound to names in vocabularyKeys): slogan
 * (big text from `params.text`, the reveal chant), hearts,
 * confetti, snow, heat. Particles are
 * deterministic (position/delay derived from the index) so the
 * layer renders identically on replay and in tests. Unknown ids
 * render nothing visible but stay on the DOM as data attributes,
 * so a script referencing an unimplemented effect is inspectable
 * instead of silently blank. Pure CSS keyframes; no animation
 * library. The layer never intercepts taps.
 */
const props = defineProps<{
  effects: ResolvedEffect[];
  /** Segment id; changing it restarts one-shot animations. */
  segmentKey?: string;
}>();

const slogan = computed(
  () =>
    props.effects.find(
      (effect) => vocabularyKeyOrSelf(effect.id) === effectIds.slogan,
    )?.params.text,
);
const has = (key: string) =>
  props.effects.some((effect) => vocabularyKeyOrSelf(effect.id) === key);

interface Particle {
  style: Record<string, string>;
  glyph?: string;
  color?: string;
}

/** Deterministic pseudo-spread: same index, same particle. */
function spread(count: number, make: (i: number) => Particle): Particle[] {
  return Array.from({ length: count }, (_, i) => make(i));
}

const hearts = computed(() =>
  has(effectIds.hearts)
    ? spread(14, (i) => ({
        glyph: "♥",
        style: {
          left: `${6 + ((i * 37) % 88)}%`,
          animationDelay: `${(i % 7) * 0.28}s`,
          fontSize: `${22 + ((i * 13) % 26)}px`,
          color: ["#ff5d8f", "#ff8fb5", "#e63946"][i % 3],
        },
      }))
    : [],
);

const confetti = computed(() =>
  has(effectIds.confetti)
    ? spread(28, (i) => ({
        style: {
          left: `${3 + ((i * 29) % 94)}%`,
          animationDelay: `${(i % 9) * 0.22}s`,
          background: ["#ffd93b", "#ff5d8f", "#4cc9f0", "#80ed99", "#c9a7eb"][
            i % 5
          ],
          transform: `rotate(${(i * 47) % 180}deg)`,
        },
      }))
    : [],
);

const snow = computed(() =>
  has(effectIds.snow)
    ? spread(30, (i) => ({
        glyph: "❄",
        style: {
          left: `${2 + ((i * 31) % 96)}%`,
          animationDelay: `${(i % 10) * 0.45}s`,
          animationDuration: `${3.6 + ((i * 7) % 20) / 10}s`,
          fontSize: `${14 + ((i * 11) % 18)}px`,
        },
      }))
    : [],
);

const heat = computed(() =>
  has(effectIds.heat)
    ? spread(9, (i) => ({
        glyph: "〰",
        style: {
          left: `${34 + ((i * 9) % 32)}%`,
          animationDelay: `${(i % 5) * 0.35}s`,
          fontSize: `${26 + ((i * 7) % 16)}px`,
        },
      }))
    : [],
);
</script>

<template>
  <div
    :key="segmentKey"
    class="effect-layer"
    aria-hidden="true"
    :data-effect-ids="effects.map((effect) => effect.id).join(' ')"
  >
    <p v-if="slogan" class="effect-slogan">{{ slogan }}</p>
    <span
      v-for="(particle, i) in hearts"
      :key="`heart-${i}`"
      class="particle particle-heart"
      :style="particle.style"
      >{{ particle.glyph }}</span
    >
    <span
      v-for="(particle, i) in confetti"
      :key="`confetti-${i}`"
      class="particle particle-confetti"
      :style="particle.style"
    />
    <span
      v-for="(particle, i) in snow"
      :key="`snow-${i}`"
      class="particle particle-snow"
      :style="particle.style"
      >{{ particle.glyph }}</span
    >
    <span
      v-for="(particle, i) in heat"
      :key="`heat-${i}`"
      class="particle particle-heat"
      :style="particle.style"
      >{{ particle.glyph }}</span
    >
  </div>
</template>

<style scoped>
.effect-layer {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}
.effect-slogan {
  position: absolute;
  left: 50%;
  top: 16%;
  margin: 0;
  transform: translateX(-50%);
  font-size: clamp(40px, 9vw, 96px);
  font-weight: 900;
  letter-spacing: 0.04em;
  white-space: nowrap;
  color: #ffd93b;
  -webkit-text-stroke: 3px #3d2c29;
  text-shadow:
    0 4px 0 #3d2c29,
    0 0 34px rgba(255, 217, 59, 0.85);
  animation: slogan-pop 900ms cubic-bezier(0.2, 1.6, 0.4, 1) both;
}
@keyframes slogan-pop {
  0% {
    transform: translateX(-50%) scale(0.2) rotate(-6deg);
    opacity: 0;
  }
  60% {
    transform: translateX(-50%) scale(1.15) rotate(2deg);
    opacity: 1;
  }
  100% {
    transform: translateX(-50%) scale(1) rotate(0deg);
    opacity: 1;
  }
}
.particle {
  position: absolute;
  top: -8%;
  line-height: 1;
  opacity: 0;
  will-change: transform, opacity;
}
.particle-heart {
  top: auto;
  bottom: 12%;
  animation: heart-rise 2.8s ease-out infinite;
}
@keyframes heart-rise {
  0% {
    transform: translateY(0) scale(0.6);
    opacity: 0;
  }
  18% {
    opacity: 1;
  }
  100% {
    transform: translateY(-46vh) translateX(18px) scale(1.15) rotate(14deg);
    opacity: 0;
  }
}
.particle-confetti {
  width: 12px;
  height: 18px;
  border-radius: 3px;
  animation: confetti-fall 3.2s ease-in infinite;
}
@keyframes confetti-fall {
  0% {
    transform: translateY(0) rotate(0deg);
    opacity: 0;
  }
  12% {
    opacity: 1;
  }
  100% {
    transform: translateY(112vh) rotate(620deg);
    opacity: 0.9;
  }
}
.particle-snow {
  color: #ffffff;
  text-shadow: 0 1px 6px rgba(90, 140, 190, 0.8);
  animation: snow-fall 4.4s linear infinite;
}
@keyframes snow-fall {
  0% {
    transform: translateY(0) translateX(0) rotate(0deg);
    opacity: 0;
  }
  10% {
    opacity: 1;
  }
  100% {
    transform: translateY(112vh) translateX(36px) rotate(240deg);
    opacity: 0.85;
  }
}
.particle-heat {
  top: auto;
  bottom: 38%;
  color: rgba(255, 140, 66, 0.9);
  font-weight: 900;
  animation: heat-rise 2.2s ease-out infinite;
}
@keyframes heat-rise {
  0% {
    transform: translateY(0) scaleX(1);
    opacity: 0;
  }
  25% {
    opacity: 0.95;
  }
  100% {
    transform: translateY(-30vh) translateX(-12px) scaleX(1.4);
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .effect-slogan,
  .particle {
    animation-duration: 0.01ms;
    animation-iteration-count: 1;
  }
}
</style>
