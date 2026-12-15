<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from "vue";

import type {
  CharacterEmits,
  CharacterProps,
  MotherAction,
  MotherAppearance,
} from "@/interfaces/character";

/**
 * Mother organism (T19). Coarser SVG layers than the rabbit — body,
 * outfit color, face, arms — because her action set is smaller.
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
const outfitColor = computed(() => props.appearance?.outfitColor ?? "#b565a7");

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
  <svg
    class="mother"
    :class="[`is-${action}`, { 'faces-left': facing === 'left' }]"
    viewBox="0 0 200 240"
    role="img"
    aria-label="媽媽"
    @click="emit('tap')"
  >
    <!-- body layer -->
    <g class="layer-body">
      <circle cx="100" cy="34" r="16" fill="#5b3a29" />
      <ellipse cx="100" cy="82" rx="42" ry="48" fill="#5b3a29" />
      <ellipse cx="100" cy="86" rx="34" ry="38" fill="#ffd9b8" />
      <ellipse cx="78" cy="234" rx="16" ry="6" fill="#8a5a44" />
      <ellipse cx="122" cy="234" rx="16" ry="6" fill="#8a5a44" />
    </g>

    <!-- outfit layer -->
    <g class="layer-outfit">
      <path d="M100 122 L140 232 L60 232 Z" :fill="outfitColor" />
      <path d="M84 124 q16 12 32 0 l-4 14 q-12 8-24 0 Z" fill="#ffffff" opacity="0.55" />
    </g>

    <!-- face layer -->
    <g class="layer-face">
      <template v-if="action === 'happy' || action === 'eating'">
        <path d="M74 84 q7-7 14 0" stroke="#333" stroke-width="3" fill="none" stroke-linecap="round" />
        <path d="M112 84 q7-7 14 0" stroke="#333" stroke-width="3" fill="none" stroke-linecap="round" />
      </template>
      <template v-else>
        <circle cx="81" cy="84" r="4.5" fill="#333" />
        <circle cx="119" cy="84" r="4.5" fill="#333" />
      </template>
      <ellipse
        v-if="action === 'speaking' || action === 'eating'"
        class="mouth-speaking"
        cx="100"
        cy="104"
        rx="6"
        ry="8"
        fill="#a14d5f"
      />
      <path
        v-else-if="action === 'happy' || action === 'receiving'"
        d="M88 100 q12 10 24 0"
        stroke="#a14d5f"
        stroke-width="3"
        fill="none"
        stroke-linecap="round"
      />
      <path
        v-else
        d="M92 102 q8 5 16 0"
        stroke="#a14d5f"
        stroke-width="3"
        fill="none"
        stroke-linecap="round"
      />
      <circle cx="70" cy="98" r="7" fill="#f7c3a5" />
      <circle cx="130" cy="98" r="7" fill="#f7c3a5" />
    </g>

    <!-- arms layer -->
    <g class="layer-arms">
      <path class="arm arm-left" d="M72 146 q-26 16-30 44" stroke="#ffd9b8" stroke-width="15" fill="none" stroke-linecap="round" />
      <path class="arm arm-right" d="M128 146 q26 16 30 44" stroke="#ffd9b8" stroke-width="15" fill="none" stroke-linecap="round" />
    </g>
  </svg>
</template>

<style scoped>
.mother {
  display: block;
  width: 100%;
  height: auto;
  cursor: pointer;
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
  transform-origin: 100px 104px;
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
