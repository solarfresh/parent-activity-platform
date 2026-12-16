<script setup lang="ts">
/** Sauce parameter (R4b): the finished snack carries the child's
 *  sauce choice as a drizzle; no sauce before the sauce segment. */
defineProps<{ sauce?: string }>();
</script>

<template>
  <!-- Egg tart: fluted golden crust, glossy custard centre. -->
  <g class="prop-picture-ink">
    <ellipse cx="100" cy="140" rx="72" ry="10" class="prop-picture-shadow" />
    <path
      d="M28 78 L40 128 Q100 146 160 128 L172 78 Q158 62 144 76 Q130 60 116 74 Q100 58 84 74 Q70 60 56 76 Q42 62 28 78 Z"
      fill="#d98a2b"
    />
    <path
      d="M42 84 L50 120 M72 88 L76 128 M100 90 L100 132 M128 88 L124 128 M158 84 L150 120"
      fill="none"
      stroke="#a85f14"
      stroke-width="5"
    />
    <ellipse cx="100" cy="76" rx="64" ry="22" fill="#f7b733" />
    <ellipse cx="100" cy="74" rx="46" ry="15" fill="#fcd34d" />
    <ellipse cx="82" cy="68" rx="16" ry="5" fill="#fff3c4" stroke="none" />
    <circle cx="118" cy="78" r="4" fill="#d98a2b" stroke="none" />
    <circle cx="96" cy="82" r="3" fill="#d98a2b" stroke="none" />
    <path
      v-if="sauce"
      d="M52 74 Q68 62 84 74 Q100 86 116 74 Q132 62 148 74 Q132 90 116 84 Q100 96 84 84 Q68 90 52 74 Z"
      :fill="sauce === 'strawberry' ? '#ff4d7e' : '#b85c1e'"
      stroke="none"
      fill-opacity="0.9"
    />
    <path
      v-if="sauce === 'strawberry'"
      d="M100 66 C90 56 88 46 95 42 C100 39 104 43 105 47 C107 42 113 40 117 45 C122 51 114 60 100 66 Z"
      fill="#e4572e"
    />
  
  </g>
</template>
