<script setup lang="ts">
import SnackPicture from "./SnackPicture.vue";

/**
 * Plated finished snack (R4b): the snack on a plate with a heart,
 * parameters as in SnackPicture. Used from plating to the ending.
 */
defineProps<{ kind?: string; sauce?: string }>();
</script>

<template>
  <g class="prop-picture-ink">
    <ellipse cx="100" cy="146" rx="78" ry="9" class="prop-picture-shadow" />
    <ellipse cx="100" cy="128" rx="86" ry="24" fill="#ffffff" />
    <ellipse cx="100" cy="126" rx="64" ry="16" fill="#dff3fb" />
    <g transform="translate(38 -18) scale(0.62)">
      <SnackPicture :kind="kind" :sauce="sauce" />
    </g>
    <path
      d="M158 138 C146 128 142 119 148 113 C153 108 159 112 160 117 C161 112 168 108 173 113 C179 119 172 129 158 138 Z"
      fill="#ff6b9d"
    />
  </g>
</template>
