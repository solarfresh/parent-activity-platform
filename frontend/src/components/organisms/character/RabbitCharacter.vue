<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from "vue";

import type {
  CharacterEmits,
  CharacterProps,
  RabbitAction,
  RabbitAppearance,
} from "@/interfaces/character";

/**
 * Rabbit organism (T19). One SVG with internal layers — body, outfit,
 * face, arms — so outfit, expression, and action vary independently.
 * Implements the character contract: unknown actions stay at idle,
 * tapping only emits, finite actions emit action-done when finished.
 */
const props = withDefaults(
  defineProps<CharacterProps<RabbitAction, RabbitAppearance>>(),
  { action: "idle", facing: "right" },
);
const emit = defineEmits<CharacterEmits<RabbitAction>>();

const ACTIONS: RabbitAction[] = [
  "idle",
  "speaking",
  "happy",
  "waving",
  "pointing",
  "stirring",
  "clapping",
  "sitting",
];
const FINITE_MS = 1200;

const action = computed<RabbitAction>(() =>
  ACTIONS.includes(props.action) ? props.action : "idle",
);
const outfit = computed(() => props.appearance?.outfit ?? "apron");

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
  <svg class="rabbit" :class="[`is-${action}`, { 'faces-left': facing === 'left' }]" viewBox="0 0 200 240" role="img" aria-label="小兔子" @click="emit('tap')">
    <g class="layer-body" stroke="#3d2c29" stroke-width="4">
      <ellipse cx="70" cy="52" rx="16" ry="47" fill="#fffdf7" transform="rotate(-7 70 52)" />
      <ellipse cx="130" cy="52" rx="16" ry="47" fill="#fffdf7" transform="rotate(7 130 52)" />
      <ellipse cx="70" cy="57" rx="7" ry="34" fill="#ffb3c7" stroke="none" transform="rotate(-7 70 57)" />
      <ellipse cx="130" cy="57" rx="7" ry="34" fill="#ffb3c7" stroke="none" transform="rotate(7 130 57)" />
      <ellipse cx="100" cy="112" rx="47" ry="43" fill="#fffdf7" />
      <ellipse cx="100" cy="197" rx="43" ry="40" fill="#fffdf7" />
      <ellipse cx="75" cy="233" rx="19" ry="8" fill="#fff3d6" />
      <ellipse cx="125" cy="233" rx="19" ry="8" fill="#fff3d6" />
    </g>
    <g v-if="outfit === 'apron'" class="layer-outfit" stroke="#3d2c29" stroke-width="4" stroke-linejoin="round">
      <path d="M64 158 h72 l10 72 H54 Z" fill="#2fbf71" />
      <circle cx="76" cy="176" r="5" fill="#ffd93b" stroke="none"/><circle cx="124" cy="176" r="5" fill="#ffd93b" stroke="none"/><circle cx="100" cy="222" r="5" fill="#ffd93b" stroke="none"/>
      <path d="M76 168 h48 l7 62 H69 Z" fill="#fff8ec" />
      <path d="M100 203 c-5-9-21-4-21 5 c0 9 12 13 21 20 c9-7 21-11 21-20 c0-9-16-14-21-5" fill="#e83e6b" />
    </g>
    <g v-else-if="outfit === 'dress'" class="layer-outfit" stroke="#3d2c29" stroke-width="4" stroke-linejoin="round">
      <path d="M76 152 h48 l24 80 H52 Z" fill="#ef6f9c" />
      <path d="M76 152 h48 l5 20 H71 Z" fill="#ffb3c7" />
      <path d="M76 199 c-3-6-14-3-14 3 c0 6 8 9 14 13 c6-4 14-7 14-13 c0-6-11-9-14-3M124 199 c-3-6-14-3-14 3 c0 6 8 9 14 13 c6-4 14-7 14-13 c0-6-11-9-14-3" fill="#fff3d6" stroke-width="3"/>
      <circle cx="100" cy="158" r="8" fill="#e83e6b" />
    </g>
    <g v-else-if="outfit === 'heart' || outfit === 'star'" class="layer-outfit" stroke="#3d2c29" stroke-width="4" stroke-linejoin="round">
      <path d="M58 150 Q100 132 142 150 L148 228 Q100 246 52 228 Z" :fill="outfit === 'heart' ? '#ef5d6a' : '#2e7fd9'" />
      <path v-if="outfit === 'heart'" d="M100 176 C88 162 74 170 74 182 C74 194 88 202 100 212 C112 202 126 194 126 182 C126 170 112 162 100 176 Z" fill="#fffdf6" />
      <path v-else d="M100 162 l8 17 19 2 -14 13 4 19 -17 -10 -17 10 4 -19 -14 -13 19 -2 Z" fill="#ffd93b" />
    </g>
    <g v-else class="layer-outfit" stroke="#3d2c29" stroke-width="4" stroke-linejoin="round">
      <path d="M68 152 h18 v28 H68 Z M114 152 h18 v28 h-18 Z" fill="#2e8fc4" />
      <path d="M62 176 h76 v56 h-27 l-11-28 l-11 28 H62 Z" fill="#2e8fc4" />
      <path d="M62 188 h76 M76 176 v18 M124 176 v18" fill="none" stroke="#bfe6f5" stroke-width="5"/>
      <circle cx="77" cy="183" r="5" fill="#ffd93b"/><circle cx="123" cy="183" r="5" fill="#ffd93b"/>
      <rect x="86" y="202" width="28" height="20" rx="4" fill="#1b6f9e" />
    </g>
    <g class="layer-face">
      <circle cx="62" cy="127" r="10" fill="#ffb3c7" opacity=".85"/><circle cx="138" cy="127" r="10" fill="#ffb3c7" opacity=".85"/>
      <template v-if="action === 'happy'"><path d="M68 108 q10-10 20 0M112 108 q10-10 20 0" stroke="#3d2c29" stroke-width="4" fill="none" stroke-linecap="round"/></template>

      <template v-else><circle cx="78" cy="108" r="6" fill="#3d2c29"/><circle cx="122" cy="108" r="6" fill="#3d2c29"/><circle cx="80" cy="106" r="2" fill="#fff"/><circle cx="124" cy="106" r="2" fill="#fff"/></template>
      <ellipse cx="100" cy="120" rx="7" ry="5" fill="#ef6f9c" stroke="#3d2c29" stroke-width="3"/>
      <ellipse v-if="action === 'speaking'" class="mouth-speaking" cx="100" cy="136" rx="8" ry="10" fill="#8a4b5c" stroke="#3d2c29" stroke-width="3"/>
      <path v-else d="M88 132 q12 10 24 0" stroke="#3d2c29" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M94 137 h12 v10 q-6 4-12 0 Z" fill="#fff" stroke="#3d2c29" stroke-width="3" stroke-linejoin="round"/><path d="M100 137 v11" stroke="#3d2c29" stroke-width="2"/>
    </g>
    <g transform="translate(137 72) rotate(16)" stroke="#3d2c29" stroke-width="3.5" stroke-linejoin="round"><path d="M0 0 L-25-14 V14 Z M0 0 L25-14 V14 Z" fill="#e83e6b"/><circle r="7" fill="#ffd93b"/></g>
    <g class="layer-arms" fill="none" stroke-linecap="round">
      <path class="arm arm-left" d="M62 176 q-25 10-29 35" stroke="#3d2c29" stroke-width="21"/><path class="arm arm-left" d="M62 176 q-25 10-29 35" stroke="#fffdf7" stroke-width="14"/>
      <path class="arm arm-right" d="M138 176 q25 10 29 35" stroke="#3d2c29" stroke-width="21"/><path class="arm arm-right" d="M138 176 q25 10 29 35" stroke="#fffdf7" stroke-width="14"/>
    </g>
  </svg>
</template>

<style scoped>
.rabbit {
  display: block;
  width: 100%;
  height: auto;
  cursor: pointer;
  filter: drop-shadow(0 10px 10px rgba(61, 44, 41, 0.25));
  transform-origin: 50% 100%;
}
.rabbit.faces-left {
  transform: scaleX(-1);
}
.rabbit.is-idle {
  animation: rabbit-idle var(--character-idle-duration) var(--character-action-easing) infinite;
}
.rabbit.is-happy {
  animation: rabbit-hop var(--character-action-duration) var(--character-action-easing);
}
.mouth-speaking {
  transform-origin: 100px 134px;
  animation: rabbit-speak var(--character-speaking-duration) ease-in-out infinite alternate;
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
.is-pointing .arm-right {
  transform: rotate(-72deg);
  transition: transform var(--character-action-duration) var(--character-action-easing);
}
.is-stirring .arm-right {
  /* Keeps stirring for the whole segment (R5), matching the
     bowl's spoon; a one-shot stir read as waving. */
  animation: rabbit-stir var(--character-action-duration) var(--character-action-easing)
    infinite;
}
.rabbit.is-sitting { transform: translateY(18px) scaleY(.88); }
.is-clapping .arm-left { transform: rotate(38deg); }
.is-clapping .arm-right { transform: rotate(-38deg); }
.is-waving .arm-right {
  animation: rabbit-wave var(--character-action-duration) var(--character-action-easing);
}
@keyframes rabbit-idle {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-4px);
  }
}
.faces-left.is-idle {
  animation-name: rabbit-idle-left;
}
@keyframes rabbit-idle-left {
  0%,
  100% {
    transform: scaleX(-1) translateY(0);
  }
  50% {
    transform: scaleX(-1) translateY(-4px);
  }
}
@keyframes rabbit-hop {
  0%,
  100% {
    transform: translateY(0);
  }
  35% {
    transform: translateY(-22px);
  }
  65% {
    transform: translateY(-10px);
  }
}
@keyframes rabbit-speak {
  from {
    transform: scaleY(0.35);
  }
  to {
    transform: scaleY(1);
  }
}
@keyframes rabbit-stir {
  0%,
  100% {
    transform: rotate(0deg);
  }
  25% {
    transform: rotate(-34deg);
  }
  55% {
    transform: rotate(-58deg);
  }
  80% {
    transform: rotate(-30deg);
  }
}
@keyframes rabbit-wave {
  0%,
  100% {
    transform: rotate(0deg);
  }
  20% {
    transform: rotate(-118deg);
  }
  45% {
    transform: rotate(-92deg);
  }
  70% {
    transform: rotate(-118deg);
  }
}
</style>
