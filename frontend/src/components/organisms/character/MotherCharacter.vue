<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from "vue";

import type {
  CharacterEmits,
  CharacterProps,
  MotherAction,
  MotherAppearance,
} from "@/interfaces/character";

/**
 * Rabbit-mother organism (R4a): long ears, eyelashes, bow, purple
 * outfit and a cream heart apron, in the same thick-outline
 * storybook style as the rabbit.
 * Same contract: unknown actions stay at idle, tapping only emits,
 * finite actions emit action-done when finished.
 */
const props = withDefaults(
  defineProps<CharacterProps<MotherAction, MotherAppearance>>(),
  { action: "idle", facing: "left" },
);
const emit = defineEmits<CharacterEmits<MotherAction>>();

const ACTIONS: MotherAction[] = [
  "idle",
  "speaking",
  "happy",
  "waving",
  "receiving",
  "eating",
];
const FINITE_MS = 1200;

const action = computed<MotherAction>(() =>
  ACTIONS.includes(props.action) ? props.action : "idle",
);
const outfitColor = computed(() => props.appearance?.outfitColor ?? "#8e44ad");

let timer: ReturnType<typeof setTimeout> | null = null;
watch(action, (next) => {
  if (timer) clearTimeout(timer);
  if (next === "idle" || next === "speaking") return;
  timer = setTimeout(() => emit("action-done", next), FINITE_MS);
});
onBeforeUnmount(() => {
  if (timer) clearTimeout(timer);
});
</script>

<template>
  <svg class="mother" :class="[`is-${action}`, { 'faces-left': facing === 'left' }]" viewBox="0 0 200 240" role="img" aria-label="兔媽媽" @click="emit('tap')">
    <g class="layer-body" stroke="#3d2c29" stroke-width="4">
      <ellipse cx="70" cy="50" rx="16" ry="47" fill="#fffdf7" transform="rotate(-6 70 50)"/>
      <ellipse cx="130" cy="50" rx="16" ry="47" fill="#fffdf7" transform="rotate(6 130 50)"/>
      <ellipse cx="70" cy="55" rx="7" ry="34" fill="#ffb3c7" stroke="none" transform="rotate(-6 70 55)"/>
      <ellipse cx="130" cy="55" rx="7" ry="34" fill="#ffb3c7" stroke="none" transform="rotate(6 130 55)"/>
      <ellipse cx="100" cy="110" rx="47" ry="43" fill="#fffdf7"/>
      <ellipse cx="100" cy="197" rx="43" ry="40" fill="#fffdf7"/>
      <ellipse cx="75" cy="233" rx="19" ry="8" fill="#fff3d6"/><ellipse cx="125" cy="233" rx="19" ry="8" fill="#fff3d6"/>
    </g>
    <g class="layer-outfit" stroke="#3d2c29" stroke-width="4" stroke-linejoin="round">
      <path d="M72 150 h56 l20 82 H52 Z" :fill="outfitColor"/>
      <path d="M72 150 h56 l6 22 H66 Z" fill="#c9a7eb"/>
      <path d="M78 174 h44 l7 58 H71 Z" fill="#fff8ec"/>
      <path d="M100 202 c-5-9-21-4-21 5 c0 9 12 13 21 20 c9-7 21-11 21-20 c0-9-16-14-21-5" fill="#e83e6b"/>
    </g>
    <g class="layer-face">
      <circle cx="62" cy="125" r="10" fill="#ffb3c7" opacity=".85"/><circle cx="138" cy="125" r="10" fill="#ffb3c7" opacity=".85"/>
      <path d="M66 98 l-8-6 M70 94 l-5-9 M134 98 l8-6 M130 94 l5-9" stroke="#3d2c29" stroke-width="3.5" stroke-linecap="round"/>
      <template v-if="action === 'happy' || action === 'eating'"><path d="M68 106 q10-10 20 0M112 106 q10-10 20 0" stroke="#3d2c29" stroke-width="4" fill="none" stroke-linecap="round"/></template>

      <template v-else><circle cx="78" cy="106" r="6" fill="#3d2c29"/><circle cx="122" cy="106" r="6" fill="#3d2c29"/><circle cx="80" cy="104" r="2" fill="#fff"/><circle cx="124" cy="104" r="2" fill="#fff"/></template>
      <ellipse cx="100" cy="118" rx="7" ry="5" fill="#ef6f9c" stroke="#3d2c29" stroke-width="3"/>
      <ellipse v-if="action === 'speaking' || action === 'eating'" class="mouth-speaking" cx="100" cy="134" rx="8" ry="10" fill="#8a4b5c" stroke="#3d2c29" stroke-width="3"/>
      <path v-else d="M88 130 q12 10 24 0" stroke="#3d2c29" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M94 135 h12 v10 q-6 4-12 0 Z" fill="#fff" stroke="#3d2c29" stroke-width="3" stroke-linejoin="round"/>
    </g>
    <g transform="translate(137 70) rotate(16)" stroke="#3d2c29" stroke-width="3.5" stroke-linejoin="round"><path d="M0 0 L-25-14 V14 Z M0 0 L25-14 V14 Z" fill="#e4572e"/><circle r="7" fill="#ffd93b"/></g>
    <g class="layer-arms" fill="none" stroke-linecap="round">
      <path class="arm arm-left" d="M64 172 q-27 14-31 42" stroke="#3d2c29" stroke-width="21"/><path class="arm arm-left" d="M64 172 q-27 14-31 42" stroke="#c9a7eb" stroke-width="14"/>
      <path class="arm arm-right" d="M136 172 q27 14 31 42" stroke="#3d2c29" stroke-width="21"/><path class="arm arm-right" d="M136 172 q27 14 31 42" stroke="#c9a7eb" stroke-width="14"/>
    </g>
  </svg>
</template>

<style scoped>
.mother {
  display: block;
  width: 100%;
  height: auto;
  cursor: pointer;
  filter: drop-shadow(0 10px 10px rgba(61, 44, 41, 0.25));
  transform-origin: 50% 100%;
}
.mother.faces-left {
  transform: scaleX(-1);
}
.mother.is-idle {
  animation: mother-idle var(--character-idle-duration) var(--character-action-easing) infinite;
}
.faces-left.is-idle {
  animation-name: mother-idle-left;
}
.mother.is-happy {
  animation: mother-sway var(--character-action-duration) var(--character-action-easing);
}
.mouth-speaking {
  transform-origin: 100px 134px;
  animation: mother-speak var(--character-speaking-duration) ease-in-out infinite alternate;
}
.arm {
  transform-box: fill-box;
}
.arm-left {
  transform-origin: 100% 0%;
}
.arm-right {
  transform-origin: 0% 0%;
}
.is-receiving .arm-left {
  transform: rotate(52deg);
  transition: transform var(--character-action-duration) var(--character-action-easing);
}
.is-receiving .arm-right {
  transform: rotate(-52deg);
  transition: transform var(--character-action-duration) var(--character-action-easing);
}
.is-eating .arm-right {
  animation: mother-eat var(--character-action-duration) var(--character-action-easing);
}
.is-waving .arm-right {
  animation: mother-wave var(--character-action-duration) var(--character-action-easing);
}
@keyframes mother-idle {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-3px);
  }
}
@keyframes mother-idle-left {
  0%,
  100% {
    transform: scaleX(-1) translateY(0);
  }
  50% {
    transform: scaleX(-1) translateY(-3px);
  }
}
@keyframes mother-sway {
  0%,
  100% {
    transform: rotate(0deg);
  }
  30% {
    transform: rotate(-3deg);
  }
  65% {
    transform: rotate(3deg);
  }
}
@keyframes mother-speak {
  from {
    transform: scaleY(0.35);
  }
  to {
    transform: scaleY(1);
  }
}
@keyframes mother-eat {
  0%,
  100% {
    transform: rotate(0deg);
  }
  35% {
    transform: rotate(-96deg);
  }
  65% {
    transform: rotate(-78deg);
  }
}
@keyframes mother-wave {
  0%,
  100% {
    transform: rotate(0deg);
  }
  20% {
    transform: rotate(-116deg);
  }
  45% {
    transform: rotate(-90deg);
  }
  70% {
    transform: rotate(-116deg);
  }
}
</style>
