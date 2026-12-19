<script setup lang="ts">
import { computed } from "vue";
import { getPropPicture } from "./propPictures";

/**
 * Prop illustration by vocabulary id (R4 first batch): script data
 * references a prop picture by stable id (the same ids later key
 * the DB vocabulary table), and this component renders the drawing
 * registered for that id in propPictures.ts. Style follows the
 * transformation prototype: thick dark-brown outlines, saturated
 * storybook colours, drop shadow. The component is generic —
 * situations add registry entries, script data never carries drawing
 * code or emoji.
 *
 * An unknown id renders an explicit placeholder naming the id, so
 * a script referencing a picture that does not exist yet is visible
 * to the co-viewing parent instead of silently blank. Formal
 * load-time id validation is flow work (R2b), against the registry
 * id list. R4b: parameters (snack kind/sauce) forward to the
 * drawing component.
 */
const props = defineProps<{
  /** Prop UUID vocabulary id (propIds: eggTart, oven). Kept as string:
   *  script ids come from data and unknown ids get a placeholder. */
  pictureId: string;
  /** Resolved prop parameters (D06), forwarded to the drawing as
   *  props; drawings that take none ignore them. */
  params?: Record<string, string>;
}>();

const entry = computed(() => getPropPicture(props.pictureId));
</script>

<template>
  <svg
    class="prop-picture"
    :viewBox="entry?.viewBox ?? '0 0 200 160'"
    role="img"
    :aria-label="entry?.label ?? pictureId"
    aria-hidden="true"
  >
    <component :is="entry.component" v-if="entry" v-bind="params" />

    <!-- Unknown id: explicit placeholder for the co-viewing parent. -->
    <g v-else class="prop-picture-ink">
      <rect
        x="34"
        y="26"
        width="132"
        height="108"
        rx="14"
        fill="#f1e6da"
        stroke-dasharray="10 8"
      />
      <text x="100" y="82" text-anchor="middle" class="placeholder-mark">?</text>
      <text x="100" y="112" text-anchor="middle" class="placeholder-id">
        {{ pictureId }}
      </text>
    </g>
  </svg>
</template>

<style scoped>
.prop-picture {
  display: block;
  width: 100%;
  height: 100%;
}
.placeholder-mark {
  font-size: 44px;
  font-weight: 900;
  fill: #a85f14;
  stroke: none;
}
.placeholder-id {
  font-size: 15px;
  font-weight: 700;
  fill: #7a5c4f;
  stroke: none;
}
</style>

<!-- Shared drawing style for the registered picture components in
     ./pictures/. Not scoped: the drawings render as child
     components inside this component's <svg>, so scoped styles
     would not reach their inner elements. Class names are
     prefixed to avoid collisions. -->
<style>
.prop-picture-ink {
  stroke: #3d2c29;
  stroke-width: 6;
  stroke-linejoin: round;
  stroke-linecap: round;
}
.prop-picture-shadow {
  fill: rgba(61, 44, 41, 0.18);
  stroke: none;
}
</style>
