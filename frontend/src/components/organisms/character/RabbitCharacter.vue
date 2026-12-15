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
  <svg
    class="rabbit"
    :class="[`is-${action}`, { 'faces-left': facing === 'left' }]"
    viewBox="0 0 200 240"
    role="img"
    aria-label="小兔子"
    @click="emit('tap')"
  >
    <!-- body layer -->
    <g class="layer-body">
      <ellipse cx="72" cy="52" rx="15" ry="46" fill="#f4f1ea" />
      <ellipse cx="72" cy="56" rx="7" ry="34" fill="#f6c9d4" />
      <ellipse cx="128" cy="52" rx="15" ry="46" fill="#f4f1ea" />
      <ellipse cx="128" cy="56" rx="7" ry="34" fill="#f6c9d4" />
      <ellipse cx="100" cy="112" rx="46" ry="42" fill="#fbf9f4" />
      <ellipse cx="100" cy="196" rx="42" ry="40" fill="#fbf9f4" />
      <ellipse cx="76" cy="234" rx="18" ry="7" fill="#f4f1ea" />
      <ellipse cx="124" cy="234" rx="18" ry="7" fill="#f4f1ea" />
    </g>

    <!-- outfit layer -->
    <g v-if="outfit === 'apron'" class="layer-outfit">
      <path d="M68 168 L132 168 L140 228 L60 228 Z" fill="#7fb069" />
      <path d="M82 150 L118 150 L124 172 L76 172 Z" fill="#95c47f" />
      <path
        d="M100 196 c-6-10-24-4-24 6 c0 10 14 14 24 22 c10-8 24-12 24-22 c0-10-18-16-24-6"
        fill="#e63946"
      />
    </g>
    <g v-else-if="outfit === 'dress'" class="layer-outfit">
      <path d="M100 148 L142 230 L58 230 Z" fill="#f28bb4" />
      <circle cx="100" cy="152" r="8" fill="#e63946" />
    </g>
    <g v-else class="layer-outfit">
      <path d="M66 176 L134 176 L134 230 L108 230 L100 204 L92 230 L66 230 Z" fill="#4a7fb5" />
      <rect x="76" y="150" width="12" height="30" fill="#4a7fb5" />
      <rect x="112" y="150" width="12" height="30" fill="#4a7fb5" />
      <rect x="66" y="168" width="68" height="12" fill="#3c6a99" />
    </g>

    <!-- face layer -->
    <g class="layer-face">
      <template v-if="action === 'happy'">
        <path d="M70 108 q8-8 16 0" stroke="#333" stroke-width="3" fill="none" stroke-linecap="round" />
        <path d="M114 108 q8-8 16 0" stroke="#333" stroke-width="3" fill="none" stroke-linecap="round" />
      </template>
      <template v-else>
        <circle cx="78" cy="108" r="5" fill="#333" />
        <circle cx="122" cy="108" r="5" fill="#333" />
      </template>
      <ellipse cx="100" cy="120" rx="6" ry="4" fill="#f28bb4" />
      <ellipse v-if="action === 'speaking'" class="mouth-speaking" cx="100" cy="134" rx="7" ry="9" fill="#8a4b5c" />
      <path
        v-else-if="action === 'happy'"
        d="M86 130 q14 12 28 0"
        stroke="#8a4b5c"
        stroke-width="3"
        fill="none"
        stroke-linecap="round"
      />
      <path
        v-else
        d="M92 132 q8 6 16 0"
        stroke="#8a4b5c"
        stroke-width="3"
        fill="none"
        stroke-linecap="round"
      />
      <circle cx="64" cy="126" r="8" fill="#f9d3dd" />
      <circle cx="136" cy="126" r="8" fill="#f9d3dd" />
    </g>

    <!-- arms layer -->
    <g class="layer-arms">
      <path class="arm arm-left" d="M62 176 q-24 10-28 34" stroke="#f4f1ea" stroke-width="16" fill="none" stroke-linecap="round" />
      <path class="arm arm-right" d="M138 176 q24 10 28 34" stroke="#f4f1ea" stroke-width="16" fill="none" stroke-linecap="round" />
    </g>
  </svg>
</template>

<style scoped>
.rabbit {
  display: block;
  width: 100%;
  height: auto;
  cursor: pointer;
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
  animation: rabbit-stir var(--character-action-duration) var(--character-action-easing);
}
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
