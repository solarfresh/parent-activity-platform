<script setup lang="ts">
/** Sauce parameter (R4b): see EggTartPicture. */
defineProps<{ sauce?: string }>();
</script>

<template>
  <!-- Milk custard: white custard in a transparent glass cup. -->
  <g class="prop-picture-ink">
    <ellipse cx="100" cy="144" rx="58" ry="9" class="prop-picture-shadow" />
    <path
      d="M52 44 L62 132 Q100 144 138 132 L148 44"
      fill="#dff3fb"
      fill-opacity="0.65"
    />
    <path
      d="M57 66 L65 128 Q100 139 135 128 L143 66 Q100 80 57 66 Z"
      fill="#fffdf5"
    />
    <ellipse cx="100" cy="44" rx="48" ry="12" fill="#ffffff" />
    <ellipse cx="100" cy="43" rx="34" ry="8" fill="#fef3d8" />
    <path
      d="M118 30 Q132 12 148 16 Q146 34 128 38 Q118 38 118 30 Z"
      fill="#3fae5a"
    />
    <path
      v-if="sauce"
      d="M60 62 Q78 52 96 62 Q114 72 140 60 L138 78 Q120 88 104 78 Q84 88 64 78 Z"
      :fill="sauce === 'strawberry' ? '#ff4d7e' : '#b85c1e'"
      stroke="none"
      fill-opacity="0.9"
    />
    <path
      v-if="sauce === 'strawberry'"
      d="M100 52 C91 43 89 34 96 30 C101 27 105 31 106 35 C108 30 114 28 118 33 C123 39 115 47 100 52 Z"
      fill="#e4572e"
    />
    <path d="M70 58 L76 118" fill="none" stroke="#ffffff" stroke-width="7" />
  
  </g>
</template>
