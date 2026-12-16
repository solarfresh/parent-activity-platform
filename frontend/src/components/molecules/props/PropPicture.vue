<script setup lang="ts">
/**
 * Prop illustration by vocabulary id (R4 first batch): script data
 * references a prop picture by stable id (the same ids later key
 * the DB vocabulary table), and this component renders the matching
 * illustration. Style follows the transformation prototype: thick
 * dark-brown outlines, saturated storybook colours, drop shadow.
 * The component is generic — episodes add ids here, script data
 * never carries drawing code or emoji.
 *
 * An unknown id renders an explicit placeholder naming the id, so
 * a script referencing a picture that does not exist yet is visible
 * to the co-viewing parent instead of silently blank. Formal
 * load-time id validation is flow work (R2b).
 */
defineProps<{
  /** Prop vocabulary id, e.g. "egg-tart", "oven". */
  pictureId: string;
}>();
</script>

<template>
  <svg
    class="prop-picture"
    viewBox="0 0 200 160"
    role="img"
    :aria-label="pictureId"
    aria-hidden="true"
  >
    <!-- Egg tart: fluted golden crust, glossy custard centre. -->
    <g v-if="pictureId === 'egg-tart'" class="ink">
      <ellipse cx="100" cy="140" rx="72" ry="10" class="shadow" />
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
    </g>

    <!-- Milk custard: white custard in a transparent glass cup. -->
    <g v-else-if="pictureId === 'milk-custard'" class="ink">
      <ellipse cx="100" cy="144" rx="58" ry="9" class="shadow" />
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
      <path d="M70 58 L76 118" fill="none" stroke="#ffffff" stroke-width="7" />
    </g>

    <!-- Oven with the tart shell baking inside. -->
    <g v-else-if="pictureId === 'oven'" class="ink">
      <ellipse cx="100" cy="146" rx="70" ry="9" class="shadow" />
      <rect x="34" y="22" width="132" height="118" rx="14" fill="#e2574c" />
      <rect x="34" y="22" width="132" height="26" rx="13" fill="#c93b31" />
      <circle cx="58" cy="35" r="6" fill="#ffd166" />
      <circle cx="84" cy="35" r="6" fill="#ffd166" />
      <circle cx="142" cy="35" r="6" fill="#fff3c4" />
      <rect x="50" y="60" width="100" height="62" rx="10" fill="#5b3a29" />
      <rect x="58" y="68" width="84" height="46" rx="8" fill="#8a4b1f" />
      <path
        d="M70 104 L76 116 Q100 122 124 116 L130 104 Q120 96 110 103 Q100 95 90 103 Q80 96 70 104 Z"
        fill="#d98a2b"
      />
      <ellipse cx="100" cy="103" rx="24" ry="7" fill="#f7b733" />
      <path
        d="M66 58 q4 -8 0 -14 M100 58 q4 -8 0 -14 M134 58 q4 -8 0 -14"
        fill="none"
        stroke="#ffb703"
        stroke-width="5"
      />
    </g>

    <!-- Refrigerator with the cup chilling inside. -->
    <g v-else-if="pictureId === 'refrigerator'" class="ink">
      <ellipse cx="100" cy="148" rx="56" ry="8" class="shadow" />
      <rect x="56" y="12" width="88" height="132" rx="14" fill="#7fd1e8" />
      <path d="M56 52 L144 52" fill="none" />
      <path d="M132 26 L132 42 M132 62 L132 88" fill="none" stroke-width="7" />
      <path
        d="M76 96 L81 128 Q100 134 119 128 L124 96"
        fill="#eaf7fd"
        fill-opacity="0.8"
      />
      <path d="M78 106 L82 125 Q100 130 118 125 L122 106 Q100 113 78 106 Z" fill="#fffdf5" />
      <ellipse cx="100" cy="96" rx="24" ry="6" fill="#ffffff" />
      <g stroke="#ffffff" stroke-width="4">
        <path d="M84 24 L84 40 M76 32 L92 32 M78 26 L90 38 M90 26 L78 38" fill="none" />
      </g>
      <circle cx="72" cy="76" r="4" fill="#ffffff" stroke="none" />
      <circle cx="126" cy="118" r="4" fill="#ffffff" stroke="none" />
    </g>

    <!-- Strawberry sauce jar. -->
    <g v-else-if="pictureId === 'strawberry-sauce'" class="ink">
      <ellipse cx="100" cy="144" rx="54" ry="9" class="shadow" />
      <rect x="58" y="34" width="84" height="104" rx="16" fill="#ffe3e3" fill-opacity="0.7" />
      <path d="M58 62 L142 62 L142 122 Q142 138 126 138 L74 138 Q58 138 58 122 Z" fill="#e63950" />
      <rect x="52" y="18" width="96" height="22" rx="10" fill="#c9184a" />
      <path
        d="M100 128 Q76 112 78 92 Q80 76 100 78 Q120 76 122 92 Q124 112 100 128 Z"
        fill="#ff5d73"
      />
      <path d="M84 80 Q92 66 100 78 Q108 66 116 80 Q108 86 100 82 Q92 86 84 80 Z" fill="#3fae5a" />
      <g fill="#fff3c4" stroke="none">
        <circle cx="92" cy="96" r="2.6" />
        <circle cx="108" cy="96" r="2.6" />
        <circle cx="100" cy="108" r="2.6" />
        <circle cx="90" cy="112" r="2.6" />
        <circle cx="110" cy="112" r="2.6" />
      </g>
      <path d="M70 52 L70 124" fill="none" stroke="#ffffff" stroke-width="7" />
    </g>

    <!-- Caramel sauce jar. -->
    <g v-else-if="pictureId === 'caramel-sauce'" class="ink">
      <ellipse cx="100" cy="144" rx="54" ry="9" class="shadow" />
      <rect x="58" y="34" width="84" height="104" rx="16" fill="#fdf0d5" fill-opacity="0.7" />
      <path d="M58 66 Q76 54 90 66 Q104 78 118 66 Q132 56 142 64 L142 122 Q142 138 126 138 L74 138 Q58 138 58 122 Z" fill="#c97b1e" />
      <path d="M84 66 q0 16 6 16 q6 0 6 -14 M116 68 q0 12 5 12 q5 0 5 -10" fill="#c97b1e" />
      <rect x="52" y="18" width="96" height="22" rx="10" fill="#8a4b1f" />
      <path
        d="M100 122 Q82 122 82 106 Q82 92 98 92 Q112 92 112 104 Q112 114 101 114 Q92 114 92 105"
        fill="none"
        stroke="#ffd166"
        stroke-width="7"
      />
      <path d="M70 52 L70 124" fill="none" stroke="#ffffff" stroke-width="7" />
    </g>

    <!-- Milk carton. -->
    <g v-else-if="pictureId === 'milk'" class="ink">
      <ellipse cx="100" cy="146" rx="52" ry="8" class="shadow" />
      <path d="M64 52 L100 26 L136 52 L136 138 L64 138 Z" fill="#ffffff" />
      <path d="M64 52 L136 52 L100 26 Z" fill="#7fd1e8" />
      <path d="M64 84 L136 84 L136 138 L64 138 Z" fill="#dff3fb" />
      <circle cx="100" cy="110" r="20" fill="#ffffff" />
      <ellipse cx="90" cy="104" rx="7" ry="9" fill="#3d2c29" stroke="none" />
      <ellipse cx="112" cy="116" rx="6" ry="8" fill="#3d2c29" stroke="none" />
      <path d="M64 66 L136 66" fill="none" stroke="#7fd1e8" stroke-width="6" />
    </g>

    <!-- Juice box with a straw and an orange slice. -->
    <g v-else-if="pictureId === 'juice'" class="ink">
      <ellipse cx="100" cy="146" rx="52" ry="8" class="shadow" />
      <path d="M118 44 L138 12 L152 18 L132 50" fill="#e63950" />
      <rect x="62" y="46" width="76" height="94" rx="10" fill="#ff9f1c" />
      <path d="M62 46 L138 46 L138 66 L62 66 Z" fill="#ffb703" />
      <circle cx="100" cy="104" r="24" fill="#ffd166" />
      <circle cx="100" cy="104" r="18" fill="#ff9f1c" />
      <g stroke="#ffd166" stroke-width="4">
        <path d="M100 88 L100 120 M84 104 L116 104 M89 93 L111 115 M111 93 L89 115" fill="none" />
      </g>
      <path d="M112 78 Q124 64 136 70 Q132 84 118 86 Q110 86 112 78 Z" fill="#3fae5a" />
    </g>

    <!-- Unknown id: explicit placeholder for the co-viewing parent. -->
    <g v-else class="ink">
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
.ink {
  stroke: #3d2c29;
  stroke-width: 6;
  stroke-linejoin: round;
  stroke-linecap: round;
}
.shadow {
  fill: rgba(61, 44, 41, 0.18);
  stroke: none;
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
